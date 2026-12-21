/* Calendar — PUC Goiás 2027, no network. */
const dcCal15Range='2027-03-25..2027-03-27';
function dc15NormalizeTerm(value){const m=String(value||'').trim().match(/^(20\d{2}|\d{2})\s*[/.-]?\s*([12])$/);return m?(m[1].length===2?'20'+m[1]:m[1])+'/'+m[2]:'';}
const dcCal15Term=p=>dc15NormalizeTerm(p?.semester);
const dcCal15Catalog=p=>PUC_CALENDAR[dcCal15Term(p)]||null;
const dcCal15TermDates=(p)=>{const term=dcCal15Term(p);if(!term||!validDate(p.start)||!validDate(p.end)||p.start>p.end)return false;const year=term.slice(0,4),sem=term.slice(-1),lo=sem==='1'?'02':'08',hi=sem==='1'?'06':'12';return [p.start,p.end].every(d=>d.slice(0,4)===year&&d.slice(5,7)>=lo&&d.slice(5,7)<=hi);};
const dcCal15Official=p=>excludedDates((dcCal15Catalog(p)?.excluded||[]).join('\n'));
const dcCal15Blocked=p=>new Set([...excludedDates(p.excluded||''),...dcCal15Official(p)]);
const dcCal15Suspended=(p,date)=>p.events.some(e=>e.date===date&&e.scope!=='outra'&&e.effect==='suspender');
const dcCal15Problem=(p,date)=>validDate(date)&&(dcCal15Blocked(p).has(date)||dcCal15Suspended(p,date)||(validDate(p.start)&&date<p.start)||(validDate(p.end)&&date>p.end));
const dcCal15ExceptionKey=(p,date)=>[String(p.semester||'').trim(),date,p.start,p.end,dcCal15Blocked(p).has(date),dcCal15Suspended(p,date)].join('|');
const dcCal15Approved=(p,r)=>r.manual===true&&r.calendarExceptionKey===dcCal15ExceptionKey(p,r.date)&&!!String(r.calendarExceptionReason||'').trim();
const dcCal15Applied=p=>{const term=dcCal15Term(p), c=dcCal15Catalog(p), dates=excludedDates(p.excluded||'');return !!c&&p.calendarSource===PUC_CAL_SOURCE&&dcCal15TermDates(p)&&[...dcCal15Official(p)].every(d=>dates.has(d))&&(p.calendarMilestones||[]).length>0&&(p.calendarMilestones||[]).every(m=>m.semester===term);};
const dcCal15BlockedAssessments=p=>[...p.assessments,...(p.aiDate?[{date:p.aiDate,title:'Avaliação Interdisciplinar (AI)'}]:[])].filter(a=>validDate(a.date)&&(dcCal15Blocked(p).has(a.date)||dcCal15Suspended(p,a.date)));
function dcCal15Close(){document.getElementById('modal').close();}
let dcCal15Proposal=null;
const dcCal15State=p=>JSON.stringify([p.id,p.semester,calSignature(p),p.schedule,p.assessments,p.calendarSource,p.calendarMilestones]);
reviewAcademicCalendar=function(){
 const p=current(),cal=dcCal15Catalog(p),term=dcCal15Term(p);if(!cal){toast('Não há calendário PUC incorporado para este semestre. Use ICS/TXT ou registre as exceções manualmente.');return;}
 dcCal15Proposal={type:'calendar',state:dcCal15State(p)};
 const keep=dcCal15TermDates(p);
 openModal('Conferir calendário acadêmico '+term,'<p><strong>Fonte:</strong> '+esc(PUC_CAL_SOURCE)+'</p><p>As aulas regulares não serão marcadas nos feriados abaixo. Confira antes de aplicar; o cronograma não muda até a etapa de recálculo.</p><div class="field"><label for="calendarStartChoice">Período da turma</label><select id="calendarStartChoice">'+(keep?'<option value="keep">Manter '+esc(rangeLabel(p.start,p.end))+'</option>':'<option value="">Selecione o início</option>')+cal.starts.map(([d,l])=>'<option value="'+d+'">'+esc(l)+' · fim '+esc(dateBR(cal.end))+'</option>').join('')+'</select></div><h3>Feriados e recessos</h3><ul>'+cal.excluded.map(x=>{const [a,b=a]=x.split('..');return '<li>'+esc((x===dcCal15Range?'Semana Santa — feriado/recesso: ':'')+rangeLabel(a,b))+'</li>';}).join('')+'</ul><details><summary>Atividades e prazos institucionais</summary><ul>'+cal.milestones.map(m=>'<li>'+esc(m.title+': '+rangeLabel(m.start,m.end))+'</li>').join('')+'</ul></details><p>Datas manuais e avaliações não serão apagadas. Conflitos ficarão visíveis para revisão.</p><div class="actions"><button class="primary" onclick="applyAcademicCalendar()">Confirmar e aplicar o calendário</button><button onclick="dcCal15Close()">Cancelar</button></div>');
};
applyAcademicCalendar=function(){
 const p=current(),cal=dcCal15Catalog(p),term=dcCal15Term(p),q=dcCal15Proposal;
 if(!cal||q?.type!=='calendar'||q.state!==dcCal15State(p)){toast('O plano mudou. Abra a conferência novamente.');return;}
 const d=document.getElementById('calendarStartChoice')?.value;
 if(d==='keep'){if(!dcCal15TermDates(p)){toast('As datas existentes não correspondem a este semestre. Selecione o início correto.');return;}}
 else if(cal.starts.some(([date])=>date===d)){p.start=d;p.end=cal.end;}
 else{toast('Selecione o início previsto para a turma.');return;}
 const prior=new Map((p.calendarMilestones||[]).filter(m=>m.semester===term).map(m=>[m.id,m.classDate]));
 p.calendarMilestones=cal.milestones.map(m=>({...m,semester:term,source:PUC_CAL_SOURCE,classDate:prior.get(m.id)||''}));
 p.excluded=[...new Set([...String(p.excluded||'').split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean),...cal.excluded])].join('\n');
 p.semester=term;p.calendarSource=PUC_CAL_SOURCE;p.calendarReviewed=false;p.finalReviewed=false;p.updated=new Date().toISOString();dcCal15Proposal=null;persist();dcCal15Close();render();toast('Calendário aplicado. Confira os dias de aula e gere a prévia dos encontros.');
};
const dcCal15PreviousSchedule=calculateSchedule;
calculateSchedule=function(p){const blocked=dcCal15Blocked(p);return dcCal15PreviousSchedule(p).filter(r=>r.manual||!blocked.has(r.date));};
generateSchedule=function(){
 const p=current();if(!p)return;
 if(dcCal15Catalog(p)&&!dcCal15Applied(p)){reviewAcademicCalendar();return;}
 try{
  const rows=calculateSchedule(p),delta=dcScheduleDeltaV13(p,rows);
  const manual=rows.filter(r=>r.manual&&dcCal15Problem(p,r.date)&&!dcCal15Approved(p,r));
  dcCal15Proposal={type:'schedule',state:dcCal15State(p),rows,manual};
  const count=a=>a.reduce((n,r)=>n+Number(r.lessons||0),0);
  const list=(label,arr,format=r=>dateBR(r.date))=>arr.length?'<p><strong>'+esc(label)+' ('+arr.length+')</strong>: '+arr.slice(0,12).map(r=>esc(format(r))).join('; ')+(arr.length>12?' e mais '+(arr.length-12):'')+'.</p>':'';
  openModal('Prévia do recálculo do cronograma','<p><strong>'+p.schedule.length+' → '+rows.length+' encontros</strong> · '+fmt(count(p.schedule))+' → '+fmt(count(rows))+' aulas. Nada foi alterado ainda.</p>'+list('Datas a acrescentar',delta.added)+list('Datas a retirar',delta.removed,r=>dateBR(r.date)+(r.content?' · contém conteúdo cadastrado':''))+list('Mudanças de carga',delta.changed,r=>dateBR(r.date)+': '+delta.old.get(r.date).lessons+' → '+r.lessons+' aulas')+list('Avaliações em dias sem aula, preservadas para correção',dcCal15BlockedAssessments(p),a=>dateBR(a.date)+' – '+(a.title||'Avaliação sem título'))+
    (manual.length?'<h3>Datas manuais com conflito</h3><p>Confirme e justifique cada exceção autorizada. Caso contrário, cancele para corrigir ou remover a data manual.</p>'+manual.map((r,i)=>'<div class="field"><label class="checkline"><input type="checkbox" id="dcCal15Allow'+i+'"> Manter excepcionalmente '+esc(dateBR(r.date))+' · '+esc(r.lessons)+' aulas</label><label for="dcCal15Reason'+i+'">Justificativa ou referência da autorização</label><input type="text" id="dcCal15Reason'+i+'" maxlength="300" value="'+esc(String(r.manualReason||'').slice(0,300))+'"></div>').join(''):'')+
    '<div class="actions"><button class="primary" onclick="dcCal15ApplySchedule()">Aplicar recálculo</button><button onclick="dcCal15Close()">Cancelar</button></div>');
 }catch(err){toast(err.message);}
};
function dcCal15ApplySchedule(){
 const p=current(),q=dcCal15Proposal;
 if(!p||q?.type!=='schedule'||q.state!==dcCal15State(p)){toast('O plano mudou. Gere outra prévia.');return;}
 for(let i=0;i<q.manual.length;i++){if(!document.getElementById('dcCal15Allow'+i)?.checked||!document.getElementById('dcCal15Reason'+i)?.value.trim()){toast('Confirme e justifique todas as datas manuais em conflito, ou cancele para corrigir.');return;}}
 q.manual.forEach((r,i)=>{r.calendarExceptionKey=dcCal15ExceptionKey(p,r.date);r.calendarExceptionReason=document.getElementById('dcCal15Reason'+i).value.trim().slice(0,300);});
 p.schedule=q.rows;p.scheduleSignature=calSignature(p);p.finalReviewed=false;p.updated=new Date().toISOString();dcCal15Proposal=null;persist();dcCal15Close();render();toast(p.schedule.length+' encontro(s) atualizado(s).');
}
const dcCal15OriginalExtra=applyExtraDate;
applyExtraDate=function(){
 const p=current(),date=document.getElementById('extra_date')?.value;
 if(!p||!dcCal15Problem(p,date))return dcCal15OriginalExtra();
 const reason=document.getElementById('extra_reason')?.value.trim();
 if(!reason){toast('Data sem aula ou fora do período. Informe a justificativa da autorização antes de continuar.');return;}
 if(!confirm('Manter o encontro de '+dateBR(date)+' como exceção autorizada? Essa confirmação não libera avaliações nessa data.'))return;
 const existed=p.schedule.some(r=>r.date===date);dcCal15OriginalExtra();
 const row=!existed&&p.schedule.find(r=>r.date===date&&r.manual);
 if(row){row.calendarExceptionKey=dcCal15ExceptionKey(p,date);row.calendarExceptionReason=reason.slice(0,300);persist();render();}
};
attachAssessments=function(){
 const p=current(),blocked=dcCal15Blocked(p);let count=0;
 for(const r of p.schedule){if(blocked.has(r.date)||dcCal15Suspended(p,r.date))continue;const names=p.assessments.filter(a=>a.date===r.date&&a.title).map(a=>a.group+': '+a.title);if(p.aiDate===r.date)names.push('Avaliação Interdisciplinar — AI');if(names.length){r.evaluation=[...new Set([...(r.evaluation||'').split('\n').filter(Boolean),...names])].join('\n');count++;}}
 p.finalReviewed=false;persist();render();const conflicts=dcCal15BlockedAssessments(p).length;
 toast((count?count+' encontro(s) com avaliação vinculada.':'Nenhuma avaliação vinculada.')+(conflicts?' '+conflicts+' avaliação(ões) em dias sem aula ficaram pendentes.':''));
};
const dcCal15OriginalValidate=validate;
validate=function(p){
 const issues=dcCal15OriginalValidate(p);
 if(dcCal15Catalog(p)&&!dcCal15Applied(p))issues.push({level:'error',section:'cronograma',title:'Calendário institucional ainda não aplicado',message:'Abra Cronograma → Usar calendário PUC Goiás e confira a fonte.'});
 for(const a of dcCal15BlockedAssessments(p))issues.push({level:'error',section:'avaliacao',title:'Avaliação em dia sem aula',message:(a.title||'Avaliação sem título')+' · '+dateBR(a.date)+'. Altere a data; o sistema não a move sozinho.'});
 for(const r of p.schedule.filter(r=>dcCal15Problem(p,r.date)&&(!r.manual||!dcCal15Approved(p,r))).slice(0,30))issues.push({level:'error',section:'cronograma',title:r.manual?'Data manual aguardando confirmação':'Encontro regular em data incompatível',message:dateBR(r.date)+' · reveja a prévia de cálculo. O registro não foi apagado.'});
 return issues;
};
const dcCal15OriginalView=views.cronograma;
views.cronograma=function(){
 const p=current(),cal=dcCal15Catalog(p),applied=dcCal15Applied(p),conflicts=dcCal15BlockedAssessments(p);
 const label=!cal?'Sem calendário PUC integrado para este semestre. Use ICS/TXT ou configure exceções.':applied?(p.calendarReviewed?'Aplicado e conferido':'Aplicado · conferência docente pendente'):'Disponível · aplicação pendente';
 const note='<div class="hint" role="status"><strong>Calendário: '+esc(label)+'</strong>'+(cal?'<p>Fonte: '+esc(PUC_CAL_SOURCE)+'. '+(dcCal15Term(p)==='2027/1'?'Semana Santa: 25 a 27/03/2027, sem aulas regulares.':'')+'</p>':'')+(conflicts.length?'<p><strong>'+conflicts.length+' avaliação(ões) em dias sem aula:</strong> '+conflicts.slice(0,8).map(a=>esc(dateBR(a.date)+' · '+(a.title||'Avaliação sem título'))).join('; ')+'. Corrija as datas na seção Avaliação.</p>':'')+'</div>';
 return dcCal15OriginalView().replace('<h2>9. Cronograma</h2>','<h2>9. Cronograma</h2>'+note);
};
const dcCal15OriginalTable=simpleScheduleTable;
simpleScheduleTable=function(p,editable){let n=0;return dcCal15OriginalTable(p,editable).replace(/<tr><td>[\s\S]*?<\/tr>/g,html=>{const r=p.schedule[n++];if(!r||!r.manual||!dcCal15Problem(p,r.date))return html;const label=dcCal15Approved(p,r)?'Exceção confirmada: '+r.calendarExceptionReason:'Exceção ainda não confirmada';return html.replace('</td></tr>','<br><small>'+esc(label)+'</small></td></tr>');});};
if(window.PEI_TEST)Object.assign(window.PEI_TEST,{calculateSchedule,validate,dcCal15Applied,dcCal15Blocked,dcCal15Approved,dcCal15BlockedAssessments});
function dcCal15ReadableModal(){
 const body=document.getElementById('modalBody'),actions=body?.querySelector(':scope > .actions');
 if(!actions)return;
 actions.style.cssText='position:sticky;top:0;z-index:2;background:white;padding:8px 0;border-bottom:1px solid #d7e2ed;';
 body.prepend(actions);body.scrollTop=0;
}
const dcCal15ReviewMove=reviewAcademicCalendar;
reviewAcademicCalendar=function(){dcCal15ReviewMove();if(dcCal15Proposal?.type==='calendar')dcCal15ReadableModal();};
const dcCal15ScheduleMove=generateSchedule;
generateSchedule=function(){dcCal15ScheduleMove();if(dcCal15Proposal?.type==='schedule')dcCal15ReadableModal();};
const dcCal15LayoutStage=dcCal15ReadableModal;
dcCal15ReadableModal=function(){
 const dialog=document.getElementById('modal'),body=document.getElementById('modalBody');
 if(!dialog?.open||!body)return;
 dcCal15LayoutStage();
 dialog.classList.add('dc15-calendar-dialog');
 let style=document.getElementById('dc15CalendarStyle');
 if(!style){style=document.createElement('style');style.id='dc15CalendarStyle';style.textContent='.dc15-calendar-dialog{max-height:86vh!important}.dc15-calendar-dialog .modalbody{max-height:65vh;overflow:auto;overscroll-behavior:contain}.dc15-calendar-dialog .modalbody .actions{top:0!important}';document.head.append(style);}
 dialog.addEventListener('close',()=>dialog.classList.remove('dc15-calendar-dialog'),{once:true});
 try{window.frameElement?.scrollIntoView({block:'start',behavior:'instant'});}catch{}
};
/* Keep reviewed exceptions across a recalculation and a validated JSON backup. */
const dcCal15CalculateStored=calculateSchedule;
calculateSchedule=function(p){
 const prior=new Map(p.schedule.filter(r=>r.manual).map(r=>[r.date,r]));
 return dcCal15CalculateStored(p).map(r=>{const saved=prior.get(r.date);return r.manual&&saved&&dcCal15Approved(p,saved)?{...r,calendarExceptionKey:saved.calendarExceptionKey,calendarExceptionReason:saved.calendarExceptionReason}:r;});
};
const dcCal15ImportStored=sanitizePlan;
sanitizePlan=function(data){
 const p=dcCal15ImportStored(data),raw=Array.isArray(data?.schedule)?data.schedule:[];
 const prior=new Map(raw.filter(r=>r&&r.manual===true&&validDate(r.date)).map(r=>[r.date,r]));
 for(const row of p.schedule){
  const a=prior.get(row.date);
  if(row.manual&&a&&typeof a.calendarExceptionReason==='string'&&a.calendarExceptionReason.trim()&&a.calendarExceptionKey===dcCal15ExceptionKey(p,row.date)){
   row.calendarExceptionKey=a.calendarExceptionKey;row.calendarExceptionReason=a.calendarExceptionReason.trim().slice(0,300);
  }
 }
 return p;
};
Object.assign(window.PEI_TEST,{calculateSchedule,sanitizePlan});

const dcCal15PriorProposals=scheduleProposalRows;
scheduleProposalRows=function(p){
 const blocked=dcCal15Blocked(p);
 const filtered={...p,assessments:p.assessments.filter(a=>!blocked.has(a.date)&&!dcCal15Suspended(p,a.date)),aiDate:blocked.has(p.aiDate)||dcCal15Suspended(p,p.aiDate)?'':p.aiDate};
 return dcCal15PriorProposals(filtered).filter(r=>!blocked.has(r.date)&&!dcCal15Suspended(p,r.date));
};
Object.assign(window.PEI_TEST,{dc15NormalizeTerm,dcCal15TermDates,scheduleProposalRows});

const dc15IdBeforeTermHelp=views.id;
views.id=function(){return dc15IdBeforeTermHelp()+'<div class="notice"><strong>Semestre letivo:</strong> 2027/1 (também 20271 ou 271) significa 1º semestre, de fevereiro a junho. 2027/2 (20272 ou 272) significa 2º semestre, de agosto a dezembro.</div>';};

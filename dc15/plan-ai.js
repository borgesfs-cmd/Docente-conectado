/* Plano de ensino com a IA do sistema: propostas por seção, sempre editáveis. */
(() => {
 'use strict';
 const s=v=>String(v??'').trim(),NAMES={objetivos:'Objetivos',conteudo:'Conteúdo programático',metodologia:'Metodologia e metodologias ativas',avaliacao:'Avaliações de N1 e N2',aed:'AED'};
 const VIEW={objetivos:'objetivos',conteudo:'conteudo',metodo:'metodologia',ativas:'metodologia',avaliacao:'avaliacao',aed:'aed'};
 const LAW='Resolução CNE/CP nº 1/2026';
 /* Une linhas quebradas pelo PDF antes de separar os temas da ementa. */
 const join=t=>s(t).replace(/\r/g,'').replace(/([^\n.;:!?])[ \t]*\n(?![ \t]*(?:[•–-]|\d+[.)]))[ \t]*/g,'$1 ');
 const topicsBefore=syllabusTopics;syllabusTopics=function(t){return topicsBefore(join(t));};
 const sign=p=>[s(p.code),s(p.name),join(p.ementa)].join('|');
 const ai=(p,k)=>p?.aiPlan?.sign===sign(p)?p.aiPlan[k]?.data:null;
 const lines=xs=>xs.map((x,i)=>(i+1)+'. '+s(x).replace(/^\d+[.)]\s*/,'')).join('\n');
 const oldContent=contentDraft,oldMethod=methodologyDraft,oldActive=activeDrafts,oldAssess=assessmentDrafts,oldGoals=objectiveDrafts,oldAed=aedDraft,oldSource=teachingSource;
 contentDraft=function(p){const d=ai(p,'conteudo');return d?d.unidades.map((u,i)=>'Unidade '+(i+1)+' — '+s(u.titulo).replace(/^unidade\s*\d+\s*[—:-]*\s*/i,'')+'\n'+u.topicos.map(t=>'• '+s(t)).join('\n')).join('\n\n'):oldContent(p);};
 methodologyDraft=function(p){const d=ai(p,'metodologia');return d?s(d.texto):oldMethod(p);};
 activeDrafts=function(p){const d=ai(p,'metodologia');return d?d.ativas.map(a=>({type:s(a.tipo),title:s(a.titulo),design:s(a.problema),objective:s(a.objetivo),alignment:s(a.conteudos),participants:s(a.participantes),preparation:s(a.preparacao),steps:lines(a.etapas),resources:s(a.recursos),dates:s(a.duracao),evidence:s(a.evidencia),criteria:s(a.criterios),frequency:'Registro pelo professor da participação nas etapas e da entrega do produto previsto.',score:'A definir pelo professor.',references:'Bibliografia da disciplina, a indicar pelo professor.'})):oldActive(p);};
 assessmentDrafts=function(p,g){const old=oldAssess(p,g),d=ai(p,'avaliacao');return d?d[g==='N1'?'n1':'n2'].slice(0,2).map((a,i)=>({...old[i%old.length],title:s(a.titulo),format:s(a.formato),objectives:s(a.objetivos),criteria:s(a.criterios),feedback:s(a.devolutiva)})):old;};
 objectiveDrafts=function(p,kind){const d=ai(p,'objetivos');return d?d[kind==='generalObjectives'?'gerais':'especificos'].map(s).filter(Boolean):oldGoals(p,kind);};
 aedDraft=function(p){const a=ai(p,'aed');return a?{title:s(a.titulo),objective:s(a.objetivo),content:s(a.conteudos),steps:lines(a.etapas),resources:s(a.recursos),dates:s(a.duracao),evidence:s(a.evidencia),criteria:s(a.criterios),frequency:'Validação da carga mediante entrega do produto previsto.',score:'A definir pelo professor.',references:'Bibliografia da disciplina, a indicar pelo professor.'}:oldAed(p);};
 teachingSource=function(p){return p?.aiPlan?.sign===sign(p)?'Ementa e dados informados no plano; rascunho com apoio de IA':ppcObjectivePackage(p).profile?oldSource(p):'Ementa informada no plano; roteiro geral do sistema';};

 function payload(p,secao,instrucao){
  const mins=Number(p.minutes)||0,done=(p.schedule||[]).reduce((n,r)=>n+(Number(r.lessons)||0)*mins/60,0),target=Number(p.targetHours)||0;
  const goals=ai(p,'objetivos'),content=ai(p,'conteudo');
  return {secao,curso:s(p.course).slice(0,120),disciplina:[s(p.code),s(p.name)].filter(Boolean).join(' — ').slice(0,180),periodo:s(p.period).slice(0,80),natureza:({teorica:'Teórica',laboratorio:'Laboratório',pratica:'Prática',estagio:'Estágio supervisionado',tcc:'Trabalho de Conclusão de Curso'}[p.nature]||s(p.nature)).slice(0,80),
   cargaHoraria:[target?target+' h oficiais':'',done?done.toFixed(1)+' h em encontros previstos':'',target&&done?'saldo de '+Math.max(0,target-done).toFixed(1)+' h para AED':''].filter(Boolean).join('; ').slice(0,300),
   ementa:join(p.ementa).slice(0,3200),objetivos:(s([p.general,p.specific].map(s).filter(Boolean).join('\n'))||(goals?[...goals.gerais,...goals.especificos].join('\n'):'')).slice(0,1800),conteudoAtual:(s(p.content)||(content?contentDraft(p):'')).slice(0,2200),metodologiaAtual:s(p.method).slice(0,1200),instrucao:s(instrucao).slice(0,900)};
 }
 let busy=null;
 const status=m=>{if(busy)busy.message=m;for(const el of document.querySelectorAll('[data-dc15-plan-status]'))el.textContent=m;};
 async function generate(list,instruction){
  const p=current();if(!p||busy)return;if(!s(p.ementa)){toast('Informe a ementa antes de usar a IA.');go('ementa');return;}
  const run=window.parent?.dc15Task;if(typeof run!=='function'){toast('A IA do sistema não está disponível nesta versão.');return;}
  const ctl=new AbortController();busy={ctl,message:'Começando…'};render();const ok=[];
  try{
   for(const k of list){
    status(NAMES[k]+' ('+(list.indexOf(k)+1)+' de '+list.length+'): elaborando…');
    const r=await run('plano',payload(p,k,instruction),{signal:ctl.signal,progress:m=>status(NAMES[k]+': '+m)});
    if(p.aiPlan?.sign!==sign(p))p.aiPlan={sign:sign(p)};p.aiPlan[k]={data:r.result,model:r.model,at:new Date().toISOString()};persist();ok.push(NAMES[k]);
   }
   busy=null;render();status('Propostas prontas: '+ok.join(', ')+'. Abra cada seção para revisar e aplicar.');
  }catch(err){busy=null;render();status(s(err.message)+(ok.length?' Já prontas: '+ok.join(', ')+'.':''));}
 }
 const OPEN={objetivos:[["dcReviewObjectives('generalObjectives')",'Revisar objetivos gerais'],["dcReviewObjectives('specificObjectives')",'Revisar objetivos específicos']],conteudo:[["suggestTeaching('content')",'Revisar e aplicar']],metodo:[["suggestTeaching('method')",'Revisar e aplicar']],ativas:[["suggestTeaching('active')",'Revisar e aplicar']],avaliacao:[["suggestTeaching('assessmentN1')",'Revisar N1'],["suggestTeaching('assessmentN2')",'Revisar N2']],aed:[["suggestTeaching('aed')",'Revisar e aplicar']]};
 function card(view){
  const p=current();if(!p)return '';const all=view==='ementa',k=VIEW[view],d=all?null:ai(p,k);
  return '<section class="dc15-plan-ai" aria-label="IA do sistema"><h3>'+(all?'Elaborar o plano com IA':d?'Proposta da IA pronta para revisão':'Elaborar com IA')+'</h3>'+(all?'<p>Com a ementa preenchida, a IA propõe objetivos, conteúdos, metodologia, avaliações e AED específicos da disciplina. Nada muda no plano até você revisar e aplicar.</p>':'')+
   (d?'<div class="actions">'+OPEN[view].map(([c,t])=>'<button type="button" class="primary" onclick="'+c+'">'+t+'</button>').join('')+'</div>':'')+
   '<label for="dc15PlanWish">Orientação para a IA (opcional)</label><textarea id="dc15PlanWish" maxlength="900" rows="2" placeholder="Ex.: turma noturna, ênfase em casos clínicos, usar seminários"></textarea><div class="actions">'+
   (busy?'<button type="button" onclick="dc15PlanAI(\'stop\')">Interromper</button>':'<button type="button" '+(d?'':'class="primary"')+' onclick="dc15PlanAI(\''+(all?'todas':k)+'\')">'+(all?'Elaborar todas as seções':d?'Gerar outra proposta':'Elaborar esta seção')+'</button>')+'</div><p data-dc15-plan-status role="status" aria-live="polite">'+esc(busy?.message||'')+'</p></section>';
 }
 window.dc15PlanAI=function(k){if(k==='stop'){busy?.ctl.abort();return;}const w=document.getElementById('dc15PlanWish')?.value||'';generate(k==='todas'?['objetivos','conteudo','metodologia','avaliacao','aed'].filter(x=>x!=='aed'||!current().extension):[k],w);};
 for(const v of ['ementa',...Object.keys(VIEW)]){const base=views[v];if(!base||(v==='aed'))continue;views[v]=()=>{const html=base(),i=html.indexOf('</h2>');return i<0?card(v)+html:html.slice(0,i+5)+card(v)+html.slice(i+5);};}
 const aedBase=views.aed;views.aed=()=>{const html=aedBase();if(current()?.extension)return html;const i=html.indexOf('</h2>');return i<0?card('aed')+html:html.slice(0,i+5)+card('aed')+html.slice(i+5);};
 /* Transparência: ao aplicar uma proposta da IA, o plano passa a informar o uso. */
 const NOTE='Este plano de ensino foi elaborado com apoio de inteligência artificial e revisado pelo professor responsável ('+LAW+', arts. 13 e 14).';
 function declare(p,key){
  p.aiUse=Array.isArray(p.aiUse)?p.aiUse:[];p.aiUse.push({secao:key,modelo:s(p.aiPlan?.[key]?.model),em:new Date().toISOString()});
  if(!s(p.aiText).includes('elaborado com apoio de inteligência artificial')){p.aiText=(s(p.aiText)+'\n\n'+NOTE).trim();p.aiReviewed=false;setTimeout(()=>toast('Proposta aplicada. O plano agora informa o uso de IA, na seção de orientações de IA.'),50);}
  persist();
 }
 const applyBefore=applyTeachingSuggestion;
 applyTeachingSuggestion=function(){const p=current(),kind=teachingDraft?.kind,n=(p?.suggestionRecords||[]).length,r=applyBefore();const key={content:'conteudo',method:'metodologia',active:'metodologia',aed:'aed',assessmentN1:'avaliacao',assessmentN2:'avaliacao'}[kind];if(p&&key&&ai(p,key)&&(p.suggestionRecords||[]).length>n)declare(p,key);return r;};
 const goalsBefore=dcApplyGoalSuggestions;
 dcApplyGoalSuggestions=function(...a){const p=current(),b=JSON.stringify([p?.generalObjectives,p?.specificObjectives]),r=goalsBefore(...a);if(p&&ai(p,'objetivos')&&JSON.stringify([p.generalObjectives,p.specificObjectives])!==b)declare(p,'objetivos');return r;};
 const css=document.createElement('style');css.textContent='.dc15-plan-ai{border:1px solid #bcd3ea;background:#f3f8fd;border-radius:14px;padding:14px 16px;margin:10px 0 16px}.dc15-plan-ai h3{margin:0 0 6px}.dc15-plan-ai textarea{min-height:58px}.dc15-plan-ai p{margin:6px 0}';document.head.append(css);
 Object.assign(window.PEI_TEST,{contentDraft,objectiveDrafts,assessmentDrafts,activeDrafts,syllabusTopics,dc15PlanPayload:payload});
 render();
})();

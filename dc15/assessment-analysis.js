/* Descriptive and qualitative item review: never estimative from student data. */
(() => {
 dcProofDefaults.academicTerm='2027/1';
 const layout='.dc-paper .exam-analysis{border-top:2px solid #24435b;margin-top:1.35rem;padding-top:1rem}.dc-paper .exam-analysis>h2{font-size:1.25rem;margin-bottom:.55rem}.dc-paper .exam-analysis-item{border-top:1px solid #becbd7;margin-top:.8rem;padding-top:.45rem}.dc-paper .exam-analysis-item-title{font:700 11pt/1.4 Arial,sans-serif;color:#24435b;margin:.1rem 0 .35rem}@media print{.dc-paper .exam-analysis-item-title{break-after:avoid}.dc-paper .exam-analysis p{orphans:2;widows:2}}';
 dcPaperStyle+=layout;const css=document.createElement('style');css.textContent=layout;document.head.append(css);
 const INEP='https://download.inep.gov.br/bni/enade/guia_de_elaboracao_revisao_de_itens_v1.pdf';
 const TCT='https://download.inep.gov.br/publicacoes/institucionais/avaliacoes_e_exames_da_educacao_basica/enem_procedimentos_de_analise.pdf';
 const s=v=>String(v??'').trim();
 const normalize=x=>s(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function rows(e,p){
  if(p.sourceMode==='bank')return e.items.map((q,i)=>({key:'b:'+q.id,num:i+1,type:q.type||'Não informado',points:Number(q.points),topic:s(q.dc15Topic),competency:s(q.competency),bloom:s(q.bloom),difficulty:s(q.difficulty),stem:s(q.stem),command:s(q.command),alts:q.type==='Objetiva'?q.alternatives.filter(v=>s(v)):[],allAlts:q.alternatives,keySet:q.type==='Objetiva'?Number.isInteger(+q.correct)&&s(q.correct)!==''&&!!s(q.alternatives[Number(q.correct)]):null,keyIndex:s(q.correct)===''?null:Number(q.correct),reason:s(q.justification),rubric:s(q.rubric),expected:s(q.expected),known:true}));
  return dcProLines(p.body).items.map(q=>({key:'t:'+q.num,num:q.num,type:q.alts.length?'Objetiva (identificada pelo texto)':'Formato a confirmar',points:q.points===''?null:Number(String(q.points).replace(',','.')),topic:'',competency:'',bloom:'',difficulty:'',stem:s(q.lines.join('\n')),command:'',alts:q.alts.map(a=>s(a.lines.join('\n'))),keySet:null,keyIndex:null,reason:'',rubric:'',expected:'',known:false}));
 }
 function notes(e){
  const raw=e.dc16Review&&typeof e.dc16Review==='object'?e.dc16Review:{};
  const old=raw.items&&typeof raw.items==='object'?raw.items:{},items=Object.create(null);
  for(const [k,v] of Object.entries(old).slice(0,510)){
   if(!/^[bt]:[a-z0-9_-]{1,100}$/i.test(k)||!v||typeof v!=='object')continue;
   items[k]={signature:typeof v.signature==='string'?v.signature.slice(0,450):'',ped:typeof v.ped==='string'?v.ped.slice(0,1000):'',measure:typeof v.measure==='string'?v.measure.slice(0,1000):'',difficulty:['','Fácil','Média','Difícil'].includes(v.difficulty)?v.difficulty:''};
  }
  return {include:raw.include!==false,ped:typeof raw.ped==='string'?raw.ped.slice(0,1500):'',measure:typeof raw.measure==='string'?raw.measure.slice(0,1500):'',items};
 }
 function keyForRow(row){
  // Compare the same item text when deciding whether a stored annotation needs review.
  return [row.stem.slice(0,190),row.command.slice(0,100),row.alts.map(a=>a.slice(0,24)).join('|'),row.points,row.keyIndex].join('\u001f').slice(0,450);
 }
 function insights(r,n){
  const ped=[],measure=[],hints=[];
  if(r.topic)ped.push('Tema: '+r.topic);
  ped.push(r.competency?'Competência informada: '+r.competency:'Competência/objetivo não informado; confira o alinhamento ao que foi ensinado.');
  ped.push(r.bloom?'Bloom pretendido: '+r.bloom:'Nível cognitivo não classificado; confira o tipo de raciocínio que a resposta exige.');
  if(r.known&&!r.command)ped.push('Comando em branco.');
  if(/\b(?:exceto|incorret[ao]|não se aplica|nao se aplica)\b/i.test(r.stem+' '+r.command))ped.push('Há formulação negativa ou de exceção; confira se o comando é inequívoco.');
  if(r.type.startsWith('Objetiva')){
   measure.push(r.alts.length+' alternativa(s) identificada(s).');
   if(r.alts.length<3)hints.push('Há menos de três alternativas identificadas.');
   if(new Set(r.alts.map(normalize)).size<r.alts.length)hints.push('Há alternativas repetidas ou equivalentes na redação normalizada.');
   if(r.known&&!r.keySet)hints.push('A chave não aponta para alternativa preenchida.');
   if(r.known&&r.keySet&&!r.reason)ped.push('Inclua a justificativa do gabarito e revise as alternativas incorretas.');
   const a=r.alts.map(v=>s(v).split(/\s+/).length);
   if(a.length>2&&Math.max(...a)>=7&&Math.max(...a)>2.5*Math.max(1,Math.min(...a)))hints.push('As alternativas têm extensões bem diferentes; veja se isso oferece pista involuntária.');
   if(!r.known)hints.push('A chave e a plausibilidade das alternativas devem ser conferidas com o gabarito de referência.');
  }else if(r.known){
   if(!r.rubric||!r.expected)hints.push('Falta rubrica ou resposta esperada; confira critérios e pontuação antes de usar.');
   else measure.push('Há rubrica e resposta esperada cadastradas; confira a consistência da pontuação entre corretores.');
  }else hints.push('Confirme o formato e, se discursiva, registre critérios e resposta esperada.');
  const actual=n?.signature===keyForRow(r)?n:null;
  const difficulty=actual?.difficulty||r.difficulty;
  measure.unshift(difficulty?'Dificuldade prevista pelo professor: '+difficulty+' (não medida).':'Dificuldade prevista não informada.');
  if(n&&!actual)hints.push('O item mudou desde a última anotação. Reavalie o parecer antes de incluí-lo.');
  return {ped,measure,hints,actual};
 }
 function renderAnalysis(e,p){
  const a=notes(e),list=rows(e,p);
  if(!a.include||!list.length)return '';
  const histogram=field=>{const out=new Map();for(const r of list){const k=r[field]||'Não informado';out.set(k,1+(out.get(k)||0));}return [...out].map(([k,v])=>k+': '+v).join(' · ');};
  const points=list.filter(r=>r.points!==null&&Number.isFinite(r.points));
  const weight=points.length===list.length?'Pontos identificados: '+new Intl.NumberFormat('pt-BR',{maximumFractionDigits:4}).format(points.reduce((n,r)=>n+r.points,0))+'.':'Pontos identificados em '+points.length+' de '+list.length+' questões; confira o restante.';
  const max=points.length?Math.max(...points.map(r=>r.points)):0,total=points.reduce((n,r)=>n+r.points,0);
  const share=total>0&&points.length===list.length?' Maior peso de um item: '+new Intl.NumberFormat('pt-BR',{style:'percent',maximumFractionDigits:1}).format(max/total)+' do total.':'';
  const para=(name,value)=>value?'<p class="paper-copy"><strong>'+name+':</strong> '+esc(value)+'</p>':'';
  return '<section class="exam-analysis" aria-label="Análise pedagógica e psicométrica docente"><h2>Análise pedagógica e psicométrica da avaliação</h2>'+
   '<p><strong>Pré-aplicação.</strong> Diagnóstico estrutural e parecer editável. Os alertas são pontos de revisão, não uma validação da prova.</p>'+
   para('Composição',list.length+' questão(ões). '+weight+share)+para('Formatos',histogram('type'))+para('Cobertura por competência informada',histogram('competency'))+
   para('Bloom pretendido',histogram('bloom'))+para('Parecer pedagógico do professor',a.ped)+para('Parecer psicométrico prévio do professor',a.measure)+
   '<p><strong>Não calculado:</strong> dificuldade observada, discriminação, funcionamento dos distratores, consistência interna e parâmetros de TRI dependem de respostas de uma aplicação e de condições metodológicas adequadas.</p>'+
   list.map(r=>{const x=insights(r,a.items[r.key]);return '<section class="exam-analysis-item"><h3 class="exam-analysis-item-title">Análise da questão '+esc(String(r.num).padStart(2,'0'))+'</h3>'+para('Pedagógica',x.ped.join(' '))+para('Psicométrica prévia',[...x.measure,...x.hints].join(' '))+para('Observação pedagógica do professor',x.actual?.ped)+para('Observação psicométrica do professor',x.actual?.measure)+'</section>';}).join('')+
   '<p><strong>Referências técnicas:</strong> Guia de Elaboração e Revisão de Itens (Inep, 3ª ed.) e procedimentos de análise de itens (Inep). Não são regra de composição da prova local.</p></section>';
 }
 const beforeArticle=dcPaperArticle;
 dcPaperArticle=function(e,p,teacher){
  const a=beforeArticle(e,p,teacher);
  if(!teacher)return a;
  return a.replace(/<\/article>\s*$/,renderAnalysis(e,p)+'</article>');
 };
 const beforePreview=dcProofPreview;
 dcProofPreview=function(teacher){
  beforePreview(teacher);if(!teacher)return;
  const actions=$('dcModalBody').querySelector(':scope > .actions');if(!actions)return;
  actions.insertAdjacentHTML('beforeend','<button type="button" data-dc16-analysis="open">Editar análise da prova</button>');
 };
 let editExam=null;
 function open(){
  const e=exam(),a=notes(e),list=rows(e,dcProof(e));editExam={id:e.id};
  const options=list.map(r=>'<option value="'+esc(r.key)+'">Questão '+r.num+' · '+esc(r.type)+'</option>').join('');
  if(!$('dcModal').open)$('dcModal').showModal();
  $('dcModalTitle').textContent='Análise pedagógica e psicométrica';
  $('dcModalBody').innerHTML='<p>Registre seu parecer da prova e das questões. As verificações automáticas são apenas de estrutura. <a href="'+INEP+'" target="_blank" rel="noopener noreferrer">Guia do Inep</a> · <a href="'+TCT+'" target="_blank" rel="noopener noreferrer">Análise de itens</a>.</p>'+
   '<label class="check"><input type="checkbox" id="dc16Include" '+(a.include?'checked':'')+'> Incluir análise na versão do professor</label>'+
   '<div class="field"><label for="dc16Ped">Parecer pedagógico da avaliação</label><textarea id="dc16Ped" maxlength="1500">'+esc(a.ped)+'</textarea></div>'+
   '<div class="field"><label for="dc16Measure">Parecer psicométrico pré-aplicação</label><textarea id="dc16Measure" maxlength="1500">'+esc(a.measure)+'</textarea></div>'+
   '<div class="actions"><button type="button" data-dc16-analysis="save">Salvar análise geral</button><button type="button" data-dc16-analysis="back">Voltar à conferência docente</button></div>'+
   (options?'<div class="field"><label for="dc16Item">Questão para revisar</label><select id="dc16Item">'+options+'</select></div><div id="dc16ItemReview"></div>':'<p>Cadastre ou numere as questões para revisar cada item.</p>')+'<p id="dc16Status" role="status"></p>';
  item();
 }
 function item(){
  const panel=$('dc16ItemReview');if(!panel)return;
  const e=exam(),r=rows(e,dcProof(e)).find(r=>r.key===$('dc16Item').value);if(!r)return;
  const a=notes(e),prev=a.items[r.key],x=insights(r,prev);
  panel.innerHTML='<p><strong>Questão '+r.num+':</strong> '+esc(r.stem.slice(0,220)||r.command)+'</p>'+
  (prev&&!x.actual?'<p class="notice warn">O item mudou. Revise as notas anteriores e salve novamente para incluí-las.</p>':'')+
  '<div class="field"><label for="dc16Difficulty">Dificuldade prevista pelo professor</label><select id="dc16Difficulty">'+['','Fácil','Média','Difícil'].map(v=>'<option value="'+v+'" '+((prev?.difficulty||'')===v?'selected':'')+'>'+(v||'Manter a indicação do item / não informado')+'</option>').join('')+'</select></div>'+
  '<div class="field"><label for="dc16ItemPed">Observação pedagógica</label><textarea id="dc16ItemPed" maxlength="1000">'+esc(prev?.ped||'')+'</textarea></div>'+
  '<div class="field"><label for="dc16ItemMeasure">Observação psicométrica prévia</label><textarea id="dc16ItemMeasure" maxlength="1000">'+esc(prev?.measure||'')+'</textarea></div>'+
  '<button type="button" data-dc16-analysis="save-item">Salvar análise desta questão</button>';
 }
 function save(includeItem){
  const e=exam();if(!editExam||e.id!==editExam.id)return;
  const a=notes(e);a.include=$('dc16Include').checked;a.ped=$('dc16Ped').value.trim();a.measure=$('dc16Measure').value.trim();
  if(includeItem){
   const row=rows(e,dcProof(e)).find(r=>r.key===$('dc16Item')?.value);if(!row)return;
   a.items[row.key]={signature:keyForRow(row),ped:$('dc16ItemPed').value.trim(),measure:$('dc16ItemMeasure').value.trim(),difficulty:$('dc16Difficulty').value};
  }
  e.dc16Review=a;persist();const status=$('qStatus')?.textContent||'';
  $('dc16Status').textContent=/não salv|backup/i.test(status)?'A análise ficou no rascunho em memória. Exporte um backup se não puder salvar.':'Análise guardada nesta avaliação.';
 }
 document.addEventListener('click',ev=>{
  const action=ev.target.closest?.('[data-dc16-analysis]')?.dataset.dc16Analysis;
  if(action==='open')open();
  if(action==='save')save(false);
  if(action==='save-item')save(true);
  if(action==='back'){
   save($('dc16ItemReview')?.dataset.dirty==='true');editExam=null;dcProofPreview(true);
  }
 });
 document.addEventListener('change',ev=>{
  if(ev.target?.id!=='dc16Item')return;
  const old=Number(ev.target.dataset.priorIndex||0);
  if($('dc16ItemReview')?.dataset.dirty==='true'&&!confirm('Há notas ainda não salvas neste item. Trocar mesmo assim?')){ev.target.selectedIndex=old;return;}
  ev.target.dataset.priorIndex=ev.target.selectedIndex;item();$('dc16ItemReview').dataset.dirty='false';
 });
 document.addEventListener('input',ev=>{
  if(['dc16Difficulty','dc16ItemPed','dc16ItemMeasure'].includes(ev.target?.id)&&$('dc16ItemReview'))$('dc16ItemReview').dataset.dirty='true';
 });
 document.addEventListener('click',ev=>{
  if(ev.target.closest?.('[data-dc16-analysis="save-item"]')&&$('dc16ItemReview'))$('dc16ItemReview').dataset.dirty='false';
 });
 if(window.DC_TEST)Object.assign(window.DC_TEST,{renderAnalysis});
})();

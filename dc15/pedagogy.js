'use strict';
const dc15Editable = {
 conteudo:{label:'Conteúdo programático',path:'content',draft:p=>contentDraft(p)},
 metodo:{label:'Metodologia',path:'method',draft:p=>methodologyDraft(p)},
 avaliacao:{label:'Concepção de avaliação',path:'evalIntro',draft:p=>'Informe como os objetivos serão avaliados, como os critérios serão apresentados e como o estudante receberá devolutiva. Preserve os instrumentos e as regras de pontuação já definidos.'},
 ativas:{label:'Apresentação das metodologias ativas',path:'activeIntro',draft:p=>'Proponha uma tarefa em que os estudantes usem os conteúdos selecionados para analisar um problema, argumentar e revisar a resposta com base em devolutiva.'},
 cronograma:{label:'Observação do cronograma',path:'scheduleNotice',draft:p=>'Calendário e atividades serão conferidos com a turma. Ajustes de datas devem preservar a carga horária e observar as orientações institucionais.'},
};
function dc15ReviewPlan(p){
 const checks=[
  ['ementa','Ementa','Não há ementa do SOL para orientar sugestões.',!!String(p.ementa||'').trim()],
  ['objetivos','Objetivos','Registre pelo menos um objetivo geral e um específico.',!!(String(p.general||'').trim()&&String(p.specific||'').trim())],
  ['conteudo','Conteúdos','Organize o conteúdo em tópicos ou unidades.',!!String(p.content||'').trim()],
  ['metodo','Metodologia','Descreva estratégias de ensino e acompanhamento.',!!String(p.method||'').trim()],
  ['avaliacao','Avaliações','Confira se há avaliações cadastradas nas duas notas.',p.assessments.some(a=>a.group==='N1'&&a.title)&&p.assessments.some(a=>a.group==='N2'&&a.title)],
  ['cronograma','Cronograma','Confirme datas e carga das aulas com o calendário aplicável.',p.schedule.length>0&&p.calendarReviewed],
  ['apoio','Materiais','Informe os materiais ou recursos de apoio.',p.materials?.some(a=>a.title)||!!String(p.support||'').trim()]
 ];
 return checks;
}
function dc15OpenPlanReview(){
 const p=current();if(!p)return;
 const rows=dc15ReviewPlan(p);
 openModal('Revisar plano por seção','<p>O sistema verifica preenchimento. Coerência pedagógica e normas devem ser conferidas pelo professor.</p><ul>'+rows.map(([id,name,msg,ok])=>'<li><strong>'+esc(name)+':</strong> '+(ok?'há dados preenchidos; confira o conteúdo':esc(msg))+' <button type="button" class="small" onclick="document.getElementById(\'modal\').close();go(\''+id+'\')">Abrir seção</button></li>').join('')+'</ul>');
}
let dc15PlanReview=null;
function dc15ReviewSuggestion(section){
 const p=current(),c=dc15Editable[section];if(!p||!c)return;
 const before=String(p[c.path]||'');dc15PlanReview={id:p.id,section,before,origin:'Orientação local, sem IA'};
 const draft=String(p.ementa||'').trim()?c.draft(p):'';
 openModal('Comparar e editar: '+c.label,'<p id="dc15_draft_source">Orientação local, sem IA. O original não muda até você confirmar.</p><div class="grid2"><div class="field"><label for="dc15_original">Texto atual</label><textarea id="dc15_original" readonly>'+esc(before)+'</textarea></div><div class="field"><label for="dc15_draft">Proposta editável</label><textarea id="dc15_draft" maxlength="20000">'+esc(draft)+'</textarea></div></div>'+(!draft?'<p>Inclua a ementa do SOL para obter uma sugestão com contexto.</p>':'')+'<div class="actions"><button type="button" class="primary" onclick="dc15ApplySuggestion()">Aplicar somente este campo</button>'+(['conteudo','metodo'].includes(section)?'<button type="button" onclick="dc15LocalAI()" id="dc15_local_ai">Gerar sugestão automaticamente</button>':'')+'<button type="button" onclick="document.getElementById(\'modal\').close()">Fechar sem alterar</button></div><p id="dc15_ai_status" role="status"></p>');
}
function dc15ApplySuggestion(){
 const p=current(),d=dc15PlanReview,c=d&&dc15Editable[d.section],v=document.getElementById('dc15_draft')?.value.trim();
 if(!c||!p||p.id!==d.id||String(p[c.path]||'')!==d.before){toast('O plano mudou. Abra uma nova comparação.');return;}
 if(!v){toast('Edite a proposta antes de aplicar.');return;}
 if(d.before&&v!==d.before&&!confirm('Substituir somente o texto deste campo?'))return;
 p[c.path]=v;if(c.path==='method'&&p.methodPlan)p.methodPlan={strategies:v};
 p.finalReviewed=false;p.updated=new Date().toISOString();persist();document.getElementById('modal').close();render();toast('Campo atualizado após sua revisão.');
}
async function dc15LocalAI(){
 const p=current(),d=dc15PlanReview,c=d&&dc15Editable[d.section],status=document.getElementById('dc15_ai_status'),b=document.getElementById('dc15_local_ai');
 if(!c||!p||!status||!b||!String(p.ementa||'').trim()){toast('Inclua a ementa antes de testar IA local.');return;}
 const alternate=b.dataset.dc15Alternate==='true';
 if(alternate&&!confirm('A proposta atual, inclusive suas edições, será substituída somente se a nova geração terminar. Tentar outro modelo?'))return;
  b.disabled=true;status.textContent='Preparando a sugestão automática…';
 try{
  const run=window.parent?.dc15RunLocalModel;if(typeof run!=='function')throw Error('Instalação do módulo de IA não disponível neste arquivo. Abra a edição web completa.');
  const source=[p.ementa,p.general,p.specific,p.content].map(x=>String(x||'').slice(0,420)).join('\n---\n');
  const excludeModels=alternate&&window.parent?.dc15LastAIModel?[window.parent.dc15LastAIModel]:[];
  const output=await run(c.label,source,(s)=>{if(status.isConnected)status.textContent=s;},{excludeModels});
  if(!status.isConnected||current()?.id!==d.id||dc15PlanReview!==d)return;
  document.getElementById('dc15_draft').value=output;
  const model=window.parent?.dc15LastAIModel||'modelo automático';
  document.getElementById('dc15_draft_source').textContent='Rascunho de '+model+'. Verifique e edite antes de aplicar.';
  b.dataset.dc15Alternate='true';b.textContent='Gerar alternativa com outro modelo';
  status.textContent='Proposta pronta para revisão. Nada foi aplicado.';
 }catch(e){if(status.isConnected)status.textContent=(alternate?'Alternativa indisponível: ':'IA automática indisponível: ')+String(e.message||'erro').slice(0,170)+'. O texto atual foi preservado; a sugestão local sem IA continua disponível.';}
 finally{b.disabled=false;}
}
// Editing a proposed objective should also mark it for saving, and the final action must say so plainly.
const dc15ReviewObjectivesBeforeSave=window.dcReviewObjectives;
if(typeof dc15ReviewObjectivesBeforeSave==='function')window.dcReviewObjectives=function(...args){
 const result=dc15ReviewObjectivesBeforeSave(...args),body=document.getElementById('modalBody');
 if(!body)return result;
 body.querySelectorAll('[id^="dc_goal_text_"]').forEach(input=>input.addEventListener('input',()=>{
  const checkbox=document.getElementById(input.id.replace('dc_goal_text_','dc_goal_use_'));
  if(checkbox)checkbox.checked=true;
 }));
 const save=body.querySelector('button[onclick*="dcApplyGoalSuggestions"]');
 if(save)save.textContent='Salvar alterações nos objetivos';
 return result;
};
for(const name of Object.keys(dc15Editable)){
 const base=views[name];if(!base)continue;
 views[name]=()=>base()+'<div class="actions"><button type="button" onclick="dc15ReviewSuggestion(\''+name+'\')">Comparar e editar sugestão</button></div>';
}
const dc15IdReview=views.id;
views.id=()=>dc15IdReview()+'<div class="actions"><button type="button" onclick="dc15OpenPlanReview()">Revisar plano por seção</button></div>';
Object.assign(window.PEI_TEST,{dc15ReviewPlan});
render();

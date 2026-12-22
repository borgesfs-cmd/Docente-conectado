'use strict';
const dc15Editable = {
 conteudo:{label:'Conteúdo programático',path:'content',draft:p=>contentDraft(p)},
 metodo:{label:'Metodologia',path:'method',draft:p=>methodologyDraft(p)},
 avaliacao:{label:'Concepção de avaliação',path:'evalIntro',draft:p=>'Informe como os objetivos serão avaliados, como os critérios serão apresentados e como o estudante receberá devolutiva. Preserve os instrumentos e as regras de pontuação já definidos.'},
 ativas:{label:'Apresentação das metodologias ativas',path:'activeIntro',draft:p=>'Apresente duas propostas distintas de metodologias ativas, contextualizadas à ementa, aos objetivos, ao conteúdo e às características informadas da turma. Para cada proposta, descreva a tarefa e o problema, etapas, atuação de estudantes e professor, número e organização dos participantes, materiais, duração, produto/evidência e critérios de avaliação e feedback. Não invente o tamanho da turma; quando não informado, indique que deve ser confirmado pelo professor.'},
 aed:{label:'Orientações gerais das AED',path:'aedExtra',draft:p=>'Oriente o planejamento das AED a partir da carga horária oficial e das horas de encontros regulares calculadas no cronograma. Não invente datas, atividades ou carga horária; indique o saldo estimado e peça conferência docente.'},
 apoio:{label:'Materiais de apoio',path:'support',draft:p=>'Sugira tipos de materiais de apoio relacionados à ementa. Não invente títulos, autores, links ou edições; deixe referências para conferência docente.'},
 cronograma:{label:'Observação do cronograma',path:'scheduleNotice',draft:p=>'Calendário e atividades serão conferidos com a turma. Ajustes de datas devem preservar a carga horária e observar as orientações institucionais.'},
};
function dc15ReviewPlan(p){
 const checks=[
  ['ementa','Ementa','Não há ementa do SOL para orientar sugestões.',!!String(p.ementa||'').trim()],
  ['objetivos','Objetivos','Registre pelo menos um objetivo geral e um específico.',!!(String(p.general||'').trim()&&String(p.specific||'').trim())],
  ['conteudo','Conteúdos','Organize o conteúdo em tópicos ou unidades.',!!String(p.content||'').trim()],
  ['metodo','Metodologia','Descreva estratégias de ensino e acompanhamento.',!!String(p.method||'').trim()],
  ['ativas','Metodologias ativas','Planeje pelo menos duas atividades distintas e contextualizadas; detalhe participantes, etapas, materiais, produto e avaliação.',(p.activities||[]).length>=2&&(p.activities||[]).every(a=>['title','objective','participants','steps','resources','dates','evidence','criteria'].every(k=>String(a[k]||'').trim()))],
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
 openModal('Comparar e editar: '+c.label,'<p id="dc15_draft_source">Sugestão local editável. O original só muda quando você aplica a proposta.</p><div class="field"><label for="dc15_ai_instruction">O que você quer completar, modificar, acrescentar ou desenvolver neste campo?</label><textarea id="dc15_ai_instruction" maxlength="1800" placeholder="Descreva o foco, o nível de detalhe e as condições da turma."></textarea></div><div class="grid2"><div class="field"><label for="dc15_original">Texto atual</label><textarea id="dc15_original" readonly>'+esc(before)+'</textarea></div><div class="field"><label for="dc15_draft">Proposta editável</label><textarea id="dc15_draft" maxlength="20000">'+esc(draft)+'</textarea></div></div>'+(!draft?'<p>Inclua a ementa do SOL para obter uma sugestão com contexto.</p>':'')+'<div class="actions"><button type="button" class="primary" onclick="dc15ApplySuggestion()">Salvar e aplicar neste campo</button><button type="button" onclick="dc15LocalAI()" id="dc15_local_ai">Sugerir com IA</button><button type="button" onclick="document.getElementById(\'modal\').close()">Fechar sem alterar</button></div><p id="dc15_ai_status" role="status" aria-live="polite"></p>');
}
function dc15ApplySuggestion(){
 const p=current(),d=dc15PlanReview,c=d&&dc15Editable[d.section],v=document.getElementById('dc15_draft')?.value.trim();
 if(!c||!p||p.id!==d.id||String(p[c.path]||'')!==d.before){toast('O plano mudou. Abra uma nova comparação.');return;}
 if(!v){toast('Edite a proposta antes de aplicar.');return;}
 if(d.before&&v!==d.before&&!confirm('Substituir somente o texto deste campo?'))return;
 p[c.path]=v;if(c.path==='method'&&p.methodPlan)p.methodPlan={strategies:v};
 p.aiAttribution=p.aiAttribution&&typeof p.aiAttribution==='object'?p.aiAttribution:{};
 if(d.provider&&d.model)p.aiAttribution[d.section]={provider:String(d.provider).slice(0,80),model:String(d.model).slice(0,160),savedAt:new Date().toISOString()};else delete p.aiAttribution[d.section];
 p.finalReviewed=false;p.updated=new Date().toISOString();persist();document.getElementById('modal').close();render();toast('Campo atualizado após sua revisão.');
}
async function dc15LocalAI(){
 const p=current(),d=dc15PlanReview,c=d&&dc15Editable[d.section],status=document.getElementById('dc15_ai_status'),b=document.getElementById('dc15_local_ai'),instruction=String(document.getElementById('dc15_ai_instruction')?.value||'').trim();
 if(!c||!p||!status||!b||!String(p.ementa||'').trim()){toast('Inclua a ementa antes de testar IA local.');return;}
 if(!instruction){status.textContent='Descreva o que quer completar, modificar, acrescentar ou desenvolver neste campo.';document.getElementById('dc15_ai_instruction')?.focus();return;}
 const alternate=b.dataset.dc15Alternate==='true';
 if(alternate&&!confirm('A proposta atual, inclusive suas edições, será substituída somente se a nova geração terminar. Tentar outro modelo?'))return;
  b.disabled=true;status.textContent='Preparando a sugestão automática…';
 try{
  const run=window.parent?.dc15RunLocalModel;if(typeof run!=='function')throw Error('Instalação do módulo de IA não disponível neste arquivo. Abra a edição web completa.');
  const minutes=Number(p.minutes)||0,target=Number(p.targetHours)||0,scheduled=(p.schedule||[]).reduce((sum,row)=>sum+(Number(row.lessons)||0)*minutes/60,0),balance=Math.max(0,target-scheduled),meetingHours=minutes*(Number(p.lessons)||0)/60,meetingEstimate=meetingHours?Math.ceil(balance/meetingHours):null;
  const source=['Disciplina: '+String(p.name||'').slice(0,120),'Turma: '+String(p.classroom||'não informada').slice(0,100),'Período: '+String(p.period||'').slice(0,50),'Ementa: '+String(p.ementa||'').slice(0,850),'Objetivo geral: '+String(p.general||'').slice(0,450),'Objetivos específicos: '+String(p.specific||'').slice(0,650),'Conteúdo: '+String(p.content||'').slice(0,700),'Competências: '+JSON.stringify(p.competencies||[]).slice(0,450),'Metodologia: '+String(p.method||'').slice(0,450),'Avaliações: '+p.assessments.map(a=>[a.group,a.title,a.points].join(' / ')).join('; ').slice(0,400),'Créditos e carga horária oficial: '+String(p.credits||'não informados')+' créditos / '+String(target||'não informada')+' h','Encontros regulares previstos: '+String((p.schedule||[]).reduce((sum,row)=>sum+(Number(row.lessons)||0),0))+' aulas · '+scheduled.toFixed(2)+' h calculadas','Saldo aproximado para AED: '+balance.toFixed(2)+' h · equivalente a '+(meetingEstimate===null?'não calculado':meetingEstimate+' encontro(s) de '+meetingHours.toFixed(2)+' h'),'Disciplina extensionista: '+(p.extension?'sim; conferir plano de extensão':'não sinalizada como extensionista'),'Campo solicitado: '+c.label,'Instrução específica do professor: '+instruction].join('\n');
  const excludeModels=alternate&&window.parent?.dc15LastAIModel?[window.parent.dc15LastAIModel]:[];
  const output=await run(c.label,source,(s)=>{if(status.isConnected)status.textContent=s;},{excludeModels});
  if(!status.isConnected||current()?.id!==d.id||dc15PlanReview!==d)return;
  document.getElementById('dc15_draft').value=output;
  const model=window.parent?.dc15LastAIModel||'modelo automático',provider=window.parent?.dc15LastAIProvider||'IA automática';d.model=model;d.provider=provider;
  document.getElementById('dc15_draft_source').textContent='Rascunho de '+provider+' · '+model+'. Verifique e edite antes de aplicar.';
  b.dataset.dc15Alternate='true';b.textContent='Gerar alternativa com outro modelo';
  status.textContent='Proposta pronta para revisão. Nada foi aplicado.';
 }catch(e){if(status.isConnected)status.textContent=(alternate?'Alternativa indisponível: ':'IA automática indisponível: ')+String(e.message||'erro').slice(0,170)+'. O texto atual foi preservado; a sugestão local sem IA continua disponível.';}
 finally{b.disabled=false;}
}
for(const name of Object.keys(dc15Editable)){
 const base=views[name];if(!base)continue;
 views[name]=()=>{const p=current(),a=p?.aiAttribution?.[name];return base()+'<div class="actions"><button type="button" onclick="dc15ReviewSuggestion(\''+name+'\')">Comparar e editar sugestão</button></div>'+(a?'<p class="muted dc15-ai-attribution"><strong>Última sugestão aplicada com IA:</strong> '+esc(String(a.provider||'IA automática'))+' · '+esc(String(a.model||'modelo não identificado'))+'</p>':'');};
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
 const first=body.querySelector('.simple-objective');
 if(first){const tools=document.createElement('div');tools.className='dc15-objective-ai';tools.innerHTML='<label for="dc15ObjectiveAIInstruction">O que você quer completar, modificar, acrescentar ou desenvolver nos objetivos?</label><textarea id="dc15ObjectiveAIInstruction" maxlength="1800" placeholder="Informe o foco e o que a IA deve preservar ou desenvolver."></textarea><div class="actions"><button type="button" class="primary" id="dc15ObjectiveAIButton" onclick="dc15GenerateObjectiveAI()">Sugerir objetivo com IA</button><span id="dc15ObjectiveAIStatus" role="status" aria-live="polite"></span></div>';first.before(tools);}
 return result;
};
async function dc15GenerateObjectiveAI(){
 const d=dcGoalSuggestion,button=document.getElementById('dc15ObjectiveAIButton'),status=document.getElementById('dc15ObjectiveAIStatus'),area=document.getElementById('dc_goal_text_0'),use=document.getElementById('dc_goal_use_0'),p=current();
 if(!d||!button||!status||!area||!use||!p||p.id!==d.id)return;
 const alternate=button.dataset.dc15Alternate==='true';
 if(alternate&&area.value.trim()&&!confirm('A sugestão e as edições atuais serão preservadas se a nova geração falhar. Gerar alternativa?'))return;
 const run=window.parent?.dc15RunLocalModel;if(typeof run!=='function'){status.textContent='O serviço de IA não está disponível nesta versão.';return;}
 const field=d.kind==='generalObjectives'?'Objetivo geral':'Objetivo específico';
 const instruction=String(document.getElementById('dc15ObjectiveAIInstruction')?.value||'').trim();if(!instruction){status.textContent='Descreva o que deseja mudar, acrescentar ou desenvolver nos objetivos.';document.getElementById('dc15ObjectiveAIInstruction')?.focus();return;}
 const source=['Disciplina: '+String(p.name||'').slice(0,120),'Período: '+String(p.period||'').slice(0,50),'Ementa: '+String(p.ementa||'').slice(0,1000),'Conteúdo programático: '+String(p.content||'').slice(0,800),'Competências: '+JSON.stringify(p.competencies||[]).slice(0,500),'Objetivos gerais atuais: '+(p.generalObjectives||[]).map(goalText).join(' | ').slice(0,500),'Objetivos específicos atuais: '+(p.specificObjectives||[]).map(goalText).join(' | ').slice(0,500),'Tipo solicitado: '+field,'Instrução do professor: '+instruction,'Restrição: escreva exatamente um objetivo, em uma única frase, sem título, numeração, explicação ou citação. Use ação observável e não invente norma ou conteúdo.'].join('\n');
 const planId=p.id,signature=d.base;button.disabled=true;status.textContent=alternate?'Gerando alternativa…':'Gerando proposta com IA…';
 try{
  const excludeModels=alternate&&window.parent?.dc15LastAIModel?[window.parent.dc15LastAIModel]:[];
  const output=String(await run(field,source,s=>{if(status.isConnected)status.textContent=s;},{excludeModels})).trim();
  if(!status.isConnected||current()?.id!==planId||dcGoalSuggestion!==d||JSON.stringify(current()[d.kind])!==signature)throw Error('O plano mudou durante a geração. Abra novamente as sugestões.');
  if(!output)throw Error('O modelo retornou uma proposta vazia.');
  area.value=output;use.checked=true;button.dataset.dc15Alternate='true';button.textContent='Gerar alternativa com outro modelo';status.textContent='Resposta de '+(window.parent?.dc15LastAIModel||'IA local')+'. Revise o texto e clique em “Salvar alterações nos objetivos”.';
 }catch(error){if(status.isConnected)status.textContent='IA indisponível: '+String(error?.message||'erro').slice(0,170)+'. A sugestão atual foi preservada.';}
 finally{button.disabled=false;}
}
window.dc15GenerateObjectiveAI=dc15GenerateObjectiveAI;
document.addEventListener('change',event=>{if(event.target?.matches?.('[data-path]'))persist();});
const dc15AedEstimateBase=views.aed;
function dc15AedEstimate(p){if(p.extension)return '<div class="notice dc15-aed-estimate"><strong>Verificação da carga de extensão</strong><br>Para disciplina extensionista, confira a carga horária no plano de extensão e na matriz aplicável. Esta estimativa de AED não substitui o registro e os critérios do plano extensionista.</div>';const target=Number(p.targetHours)||0,minutes=Number(p.minutes)||0,lessons=Number(p.lessons)||0,per=minutes*lessons/60,scheduled=(p.schedule||[]).reduce((sum,r)=>sum+Number(r.lessons||0)*minutes/60,0);let msg;if(!target||!per)msg='Informe a carga horária oficial e a duração dos encontros na Identificação.';else if(!(p.schedule||[]).length)msg='Gere o cronograma com o calendário acadêmico para estimar os encontros regulares que cabem no semestre.';else{const missing=Math.max(0,target-scheduled),n=Math.ceil(missing/per-1e-9);msg='Carga oficial: '+fmt(target)+'h. Encontros regulares no cronograma: '+fmt(scheduled)+'h. Saldo estimado para AED: '+fmt(missing)+'h, equivalente a aproximadamente '+n+' encontro(s) de '+fmt(per)+'h.'+(n?' Planeje atividades cuja duração total corresponda ao saldo, evitando dupla contagem.':' O cronograma alcança a carga horária informada; confira se existem componentes externos sem dupla contagem.');}return '<div class="notice dc15-aed-estimate"><strong>Estimativa de AED pelo cronograma e calendário acadêmico</strong><br>'+esc(msg)+'<br><small>Estimativa indicativa: confirme carga oficial, duração dos encontros e atividades previstas para a disciplina.</small></div>';}
views.aed=()=>dc15AedEstimateBase()+'<div class="dc15-aed-estimate-wrap">'+dc15AedEstimate(current())+'</div>';
const dc15IdReview=views.id;
views.id=()=>dc15IdReview()+'<div class="actions"><button type="button" onclick="dc15OpenPlanReview()">Revisar plano por seção</button></div>';
Object.assign(window.PEI_TEST,{dc15ReviewPlan});
render();

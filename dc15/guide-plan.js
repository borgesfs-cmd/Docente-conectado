/* Assistente do plano de ensino: diz o que fazer em cada etapa e o que ainda falta. */
(() => {
 'use strict';
 const KEY='dc15.guide.plan.hidden';
 let hidden=false;try{hidden=localStorage.getItem(KEY)==='1';}catch{}
 const STEPS={
  id:['Preencha código, disciplina, professor, turma e a carga horária oficial.',['Copie os dados do sistema da universidade, sem abreviar o nome da disciplina.','A carga horária oficial é a base para o sistema conferir o cronograma e a AED.']],
  ementa:['Cole a ementa oficial, sem alterar o texto. Depois, use “Elaborar todas as seções” para a IA propor o plano inteiro.',['A ementa vem do PPC. A IA não a cria nem a modifica.','Em “Orientação para a IA”, diga o que torna a sua turma diferente: turno, ênfase, tipo de atividade.','Nada entra no plano antes de você revisar e aplicar em cada etapa.']],
  objetivos:['Revise a proposta da IA ou escreva os objetivos gerais e específicos. Explique também a ligação com as DCNs.',['O objetivo geral diz aonde a disciplina quer chegar. O específico diz o que o estudante fará para demonstrar isso.','Use verbos que possam ser observados: explicar, comparar, analisar, propor. Evite “saber” e “conhecer”.','Confira se cada parte da ementa aparece em pelo menos um objetivo específico.']],
  conteudo:['Organize a ementa em unidades, na ordem em que serão trabalhadas.',['Cada unidade deve servir a pelo menos um objetivo.','Desdobre os temas em conceitos, distinções e aplicações, e não só em títulos.','Confira se a quantidade cabe no número de aulas.']],
  metodo:['Descreva como as aulas acontecem: preparação, desenvolvimento e devolutiva.',['Cite situações próprias da disciplina. Se o texto servir para qualquer matéria, está genérico.','Diga o que o estudante faz, e não só o que o professor apresenta.']],
  ativas:['Planeje pelo menos duas atividades ativas diferentes e revise as orientações de uso de IA.',['Cada atividade precisa de um problema, etapas, tempo, produto e critérios de avaliação.','Diga aos estudantes quando a IA pode ser usada, quando não pode e como declarar o uso.']],
  avaliacao:['Cadastre pelo menos dois instrumentos para N1 e dois para N2 e confira a soma dos pontos.',['Cada instrumento deve avaliar objetivos que foram trabalhados antes dele.','Varie os formatos e escreva critérios que o estudante consiga entender.','Preveja quando e como será a devolutiva.']],
  aed:['Descreva a atividade externa da disciplina ou, se for o caso, o plano de extensão.',['A atividade precisa ter produto comprovável e tempo compatível com o saldo de horas.','Diga como a entrega será validada.']],
  apoio:['Indique os materiais, para que servem e como o estudante terá acesso.',['Confira autoria, edição e disponibilidade na biblioteca.','Lembre-se da acessibilidade: legenda, texto selecionável, descrição de imagens.']],
  cronograma:['Informe os dias de aula, gere os encontros e distribua conteúdos e avaliações.',['Confira feriados e eventos no calendário acadêmico.','Reserve encontros para devolutiva e revisão antes das provas.','Compare o total de horas com a carga horária oficial.']],
  revisao:['Resolva as correções da lista, leia o documento completo e registre a sua revisão.',['Leia como se fosse um estudante: está claro o que se espera dele?','Confira cada texto proposto pela IA. A responsabilidade pelo plano é sua.','Exporte uma cópia de segurança: o rascunho fica só neste navegador.']]
 };
 const order=()=>sections.map(x=>x[0]).filter(x=>STEPS[x]);
 const name=id=>sections.find(x=>x[0]===id)?.[2]||id;
 const issues=p=>{try{return validate(p);}catch{return [];}};
 const errors=(list,id)=>list.filter(x=>x.section===id&&x.level==='error');
 function planCard(){
  const p=current(),list=issues(p),ids=order(),i=ids.indexOf(tab),mine=errors(list,tab),soft=list.filter(x=>x.section===tab&&x.level!=='error');
  const ready=ids.filter(id=>id!=='revisao'&&!errors(list,id).length).length,total=ids.length-1,next=ids[i+1];
  if(tab==='revisao'){
   const open=ids.filter(id=>id!=='revisao'&&errors(list,id).length);
   mine.push(...open.map(id=>({title:name(id),message:errors(list,id).map(x=>x.title).join('; ')+'.',go:id})));
  }
  const row=(x,c)=>'<li class="'+c+'"><strong>'+esc(x.title)+'.</strong> '+esc(x.message)+(x.go?' <button type="button" class="small" data-guide-go="'+x.go+'">Ir para esta etapa</button>':'')+'</li>';
  return '<div class="dc15-guide-head"><div><span class="dc15-guide-tag">Assistente</span><h3>'+(mine.length?'O que fazer agora':'Etapa sem pendências obrigatórias')+'</h3></div><button type="button" class="small quiet" data-guide-hide>Ocultar</button></div>'+
   '<p>'+esc(mine.length||tab==='revisao'?STEPS[tab][0]:tab==='ementa'?'A ementa está preenchida. Confira se está igual ao PPC e use “Elaborar todas as seções” para a IA propor o plano inteiro.':'O obrigatório está preenchido. Releia com atenção antes de seguir.')+'</p>'+
   (mine.length?'<ul class="dc15-guide-list">'+mine.map(x=>row(x,'todo')).join('')+'</ul>':'')+
   (soft.length?'<details><summary>Vale conferir ('+soft.length+')</summary><ul class="dc15-guide-list">'+soft.map(x=>row(x,'soft')).join('')+'</ul></details>':'')+
   '<details><summary>Como fazer bem esta etapa</summary><ul>'+STEPS[tab][1].map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>'+
   '<div class="dc15-guide-foot"><progress max="'+total+'" value="'+ready+'" aria-label="Etapas sem pendência obrigatória"></progress><span>'+ready+' de '+total+' etapas sem pendência obrigatória</span>'+(next&&!mine.length?'<button type="button" data-guide-go="'+next+'">Ir para '+esc(name(next))+' →</button>':'')+'</div>';
 }
 const homeCard='<div class="dc15-guide-head"><div><span class="dc15-guide-tag">Assistente</span><h3>Por onde começar?</h3></div><button type="button" class="small quiet" data-guide-hide>Ocultar</button></div><ul class="dc15-guide-start"><li><strong>Tenho um plano de outro semestre.</strong> Importe o PDF ou o Word. O sistema separa os campos e você confere antes de criar o rascunho.</li><li><strong>Vou começar do zero.</strong> Toque em “Criar plano”. Basta a identificação e a ementa: a IA propõe as demais seções e você revisa cada uma.</li><li><strong>Quero só conhecer.</strong> Abra a demonstração, que usa dados fictícios.</li></ul><p>Em cada etapa, este assistente diz o que fazer, o que falta e como saber se ficou bom.</p>';
 function draw(){
  const main=document.getElementById('main');if(!main)return;
  document.querySelectorAll('.dc15-focus-menu [data-focus-step]').forEach(b=>{const p=current(),id=b.dataset.focusStep;if(!p||!STEPS[id]||id==='revisao')return;const done=!errors(issues(p),id).length;b.setAttribute('aria-label',name(id));b.setAttribute('aria-description',done?'sem pendência obrigatória':'com pendência');b.insertAdjacentHTML('beforeend','<span class="dc15-mark'+(done?' ok':'')+'" aria-hidden="true">'+(done?'✓':'falta')+'</span>');});
  const show=tab==='home'||(STEPS[tab]&&current());if(!show)return;
  const box=document.createElement('section');box.className='dc15-guide'+(hidden?' closed':'');box.setAttribute('aria-label','Assistente desta etapa');
  box.innerHTML=hidden?'<button type="button" class="small" data-guide-show>Mostrar o assistente</button>':tab==='home'?homeCard:planCard();
  if(tab==='home'){const actions=main.querySelector('.panel .actions, .panel .row');(actions||main.querySelector('.panel > h2'))?.before(box);if(!box.isConnected)main.prepend(box);}
  else{const top=main.querySelector('.dc15-focus-menu')||main.querySelector('.dc15-focus-top');if(top)top.after(box);else main.prepend(box);}
 }
 document.addEventListener('click',e=>{
  const g=e.target.closest?.('[data-guide-go]');if(g){go(g.dataset.guideGo);return;}
  const h=e.target.closest?.('[data-guide-hide]'),s=e.target.closest?.('[data-guide-show]');if(!h&&!s)return;
  hidden=!!h;try{localStorage.setItem(KEY,hidden?'1':'0');}catch{}
  render();document.querySelector(hidden?'[data-guide-show]':'[data-guide-hide]')?.focus({preventScroll:true});
 });
 const before=render;render=function(){before();draw();};
 /* Atualiza as pendências quando o professor sai de um campo, sem redesenhar o formulário. */
 document.getElementById('main')?.addEventListener('focusout',e=>{
  if(!e.target.matches?.('input,textarea,select')||hidden||tab==='home'||!STEPS[tab]||!current())return;
  setTimeout(()=>{const box=document.querySelector('.dc15-guide');if(!box||box.contains(document.activeElement)||!STEPS[tab]||!current())return;const open=[...box.querySelectorAll('details')].map(d=>d.open);box.innerHTML=planCard();const n=box.querySelectorAll('details');if(n.length===open.length)n.forEach((d,i)=>{d.open=open[i];});},150);
 });
 const css=document.createElement('style');css.textContent=`
 .teal:hover,.teal:focus,.teal:active{background:#00656c;color:#fff}
 .dc15-guide{border:1px solid #9fd0c8;border-left:5px solid #007e86;background:#f2fbf9;border-radius:14px;padding:14px 16px;margin:0 0 16px;color:#17324a}
 .dc15-guide.closed{padding:0;border:0;background:none;margin-bottom:10px}
 .dc15-guide h3{margin:4px 0 0;font-size:1.08rem}.dc15-guide p{margin:8px 0}.dc15-guide ul{margin:8px 0;padding-left:20px}.dc15-guide li{margin:5px 0}
 .dc15-guide details{margin:8px 0;border:0;background:transparent;padding:0}.dc15-guide summary{cursor:pointer;font-weight:700;color:#0a5a61;padding:6px 0;min-height:0}
 .dc15-guide-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.dc15-guide-tag{font-size:.74rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#0a5a61}
 .dc15-guide .dc15-guide-list{list-style:none;padding:0}.dc15-guide-list li{padding:8px 10px;border-radius:9px;background:#fff;border:1px solid #d5e4ea}.dc15-guide-list .todo{border-left:4px solid #b56a00}
 .dc15-guide-foot{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;font-size:.88rem}.dc15-guide-foot progress{width:120px;height:10px;accent-color:#007e86}.dc15-guide-foot button{margin-left:auto}
 .dc15-mark{margin-left:8px;font-size:.76rem;color:#8a5200;font-weight:700}.dc15-mark.ok{color:#14724d}
 @media print{.dc15-guide{display:none!important}}`;document.head.append(css);
 render();
})();

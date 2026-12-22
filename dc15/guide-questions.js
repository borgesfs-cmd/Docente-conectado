/* Assistente de questões e avaliações: seis passos, do conteúdo à prova pronta. */
(() => {
 'use strict';
 const KEY='dc15.guide.questions.hidden',OK='dc15.guide.questions.config';
 let hidden=false,confirmed={};try{hidden=localStorage.getItem(KEY)==='1';confirmed=JSON.parse(localStorage.getItem(OK)||'{}')||{};}catch{}
 const s=v=>String(v??'').trim(),pane=document.getElementById('questions'),main=document.getElementById('qMain');if(!pane||!main)return;
 const reviewed=q=>criteria.every(([k])=>q.checks?.[k]);
 function state(e){
  const drafts=Array.isArray(e.aiQuestions)?e.aiQuestions:[],items=e.items||[],waiting=drafts.filter(x=>!x.saved).length;
  const content=!!s(e.content)||DC15Materials.active(e).length>0,start=!!s(e.discipline)&&content;
  const pending=items.filter(q=>!reviewed(q)).length;
  return {drafts,items,waiting,pending,content,done:[start,start&&(step===1||!!confirmed[e.id]||drafts.length>0||items.length>0),drafts.length>0||items.length>0,items.length>0&&!waiting,items.length>0&&!pending,false]};
 }
 const STEPS=[
  {t:'Disciplina e conteúdos',view:0,
   what:(e,x)=>!s(e.discipline)?'Informe a disciplina. Você não precisa ter feito o plano de ensino aqui.':x.content?'Disciplina e conteúdos informados.':'Liste os conteúdos trabalhados ou envie os textos e slides da aula.',
   tips:['Separe os temas por ponto e vírgula. O sistema distribui as questões entre eles.','Seja específico: “extinção operante e resistência à extinção” rende questões melhores do que “aprendizagem”.','O material enviado faz a questão usar os termos que você ensinou.','Não envie dados de estudantes ou de pacientes.'],
   act:e=>[!s(e.discipline)?'Informar a disciplina':'Informar os conteúdos',()=>focus(!s(e.discipline)?'e_discipline':'e_content')]},
  {t:'Quantidade e formato',view:0,
   what:()=>'Escolha quantas questões, 4 ou 5 alternativas, a dificuldade e o raciocínio esperado.',
   tips:['Para uma prova de 90 minutos, calcule cerca de 3 minutos por objetiva e 15 por discursiva, e ajuste à sua turma.','“Variar os formatos” mistura situação-problema, afirmações e asserção-razão.','“Aplicar” e “Analisar” pedem uso do conceito em uma situação. “Lembrar” pede só memória.'],
   act:e=>['Já escolhi, continuar',()=>{confirmed[e.id]=1;try{localStorage.setItem(OK,JSON.stringify(confirmed));}catch{}draw();}],second:['Ver as opções',()=>focus('dc15ItemFormat')]},
  {t:'Gerar as questões',view:1,
   what:()=>'Peça à IA do sistema. Cada questão é elaborada, resolvida por outro modelo sem ver o gabarito e reescrita se estiver fraca.',
   tips:['O uso gratuito é compartilhado entre os professores. Se demorar, aguarde a contagem na tela.','Prefere outra IA? Copie o pedido, use a sua e cole a resposta na mesma tela.','Já tem questões prontas? Cadastre-as em “Banco e exportação”.'],
   act:()=>['Abrir a geração com IA',()=>{const b=document.querySelector('[data-dc15-gen=open]');if(b&&step===0)b.click();else open(1);}]},
  {t:'Conferir as propostas',view:1,
   what:(e,x)=>x.waiting?'Leia cada proposta e guarde as que aprovar. Restam '+x.waiting+' por decidir.':'Guarde no banco as questões que você aprovar.',
   tips:['Responda antes de olhar o gabarito. Se você hesitar entre duas opções, o estudante também vai hesitar.','Leia só o enunciado e o comando: dá para entender a tarefa sem as alternativas?','Em cada distrator, pergunte que erro levaria um estudante até ele. Se nenhum levaria, peça para reescrever.','Aviso de gabarito divergente: confira o conceito em uma fonte antes de guardar.','Use “O que mudar nesta questão?” para pedir ajustes com as suas palavras.'],
   act:()=>['Ver as propostas',()=>open(1)]},
  {t:'Revisar cada questão',view:2,
   what:(e,x)=>x.pending?x.pending+(x.pending===1?' questão ainda precisa':' questões ainda precisam')+' da sua revisão. Abra cada uma, leia e marque os itens de conferência.':'Todas as questões foram conferidas.',
   tips:['Confira conceito, gabarito único, linguagem e dados do caso.','A correta não pode se destacar por ser a mais longa ou a mais técnica.','Na discursiva, veja se o padrão de resposta aceita caminhos diferentes e corretos.','A responsabilidade pela questão é do professor, mesmo quando a IA elaborou.'],
   act:()=>['Abrir o banco de questões',()=>open(2)]},
  {t:'Montar a prova',view:2,
   what:()=>'Coloque as questões no modelo da PUC Goiás, preencha o cabeçalho e confira a versão do aluno antes de imprimir.',
   tips:['Confira se os pontos somam o valor da prova.','Leia a versão do aluno inteira, procurando gabarito ou marcas esquecidas.','Guarde o gabarito e as rubricas em arquivo separado.','Mantenha a declaração de uso de IA quando ela tiver sido usada.','Exporte uma cópia de segurança: o rascunho fica só neste navegador.'],
   act:()=>['Abrir o modelo da prova',()=>document.getElementById('dcOpenPaper')?.click()]}
 ];
 function open(i){if(step!==i)document.querySelector('#steps [data-step="'+i+'"]')?.click();}
 function focus(id){open(0);setTimeout(()=>{const el=document.getElementById(id);if(!el)return;el.scrollIntoView({block:'center'});el.focus({preventScroll:true});},60);}
 const box=document.createElement('aside');box.id='dc15QGuide';box.setAttribute('aria-label','Assistente de questões');
 const wrap=document.createElement('div');wrap.className='dc15-q-layout';main.before(wrap);wrap.append(main,box);
 let picked=null,last='';
 function draw(){
  const e=exam();if(!e)return;
  if(hidden){wrap.classList.add('no-guide');box.innerHTML='<button type="button" data-qguide="show">Mostrar o assistente</button>';return;}
  wrap.classList.remove('no-guide');
  if(qpModeNeedsSource(qpConfig(e))){box.innerHTML='<div class="dc15-guide-head"><div><span class="dc15-guide-tag">Assistente</span><h3>Trabalhar com uma prova existente</h3></div><button type="button" data-qguide="hide">Ocultar</button></div><p>Cole ou envie as questões que serão analisadas, diga o que quer revisar e gere o pedido para copiar na sua IA.</p><p>Para criar questões novas com a IA do sistema, escolha “Elaborar questões” ou “Montar avaliação”.</p>';return;}
  const x=state(e);let now=x.done.indexOf(false);if(now<0)now=5;
  const sign=e.id+':'+now;if(sign!==last){last=sign;picked=null;}
  const i=picked??now,st=STEPS[i],[label,run]=st.act(e);box._run=run;box._second=st.second?.[1];
  const keep=box.querySelector('details')?.open;
  box.innerHTML='<div class="dc15-guide-head"><div><span class="dc15-guide-tag">Assistente · passo '+(i+1)+' de 6</span><h3>'+esc(st.t)+'</h3></div><button type="button" data-qguide="hide">Ocultar</button></div><p>'+esc(st.what(e,x))+'</p><div class="dc15-guide-actions"><button type="button" class="primary" data-qguide="run">'+esc(label)+'</button>'+(st.second?'<button type="button" data-qguide="second">'+esc(st.second[0])+'</button>':'')+'</div><details'+(keep?' open':'')+'><summary>Como fazer bem este passo</summary><ul>'+st.tips.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></details><ol class="dc15-guide-steps">'+STEPS.map((y,j)=>'<li class="'+(x.done[j]?'done':'')+(j===now?' now':'')+'"><button type="button" data-qguide="pick" data-i="'+j+'"'+(j===i?' aria-current="step"':'')+'><b aria-hidden="true">'+(x.done[j]?'✓':j+1)+'</b>'+esc(y.t)+(x.done[j]?'<span class="dc15-sr"> (feito)</span>':'')+'</button></li>').join('')+'</ol>';
 }
 box.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-qguide]');if(!b)return;const k=b.dataset.qguide;
  if(k==='run'){box._run?.();return;}if(k==='second'){box._second?.();return;}
  if(k==='pick'){picked=Number(b.dataset.i);const v=STEPS[picked].view;open(v);draw();box.querySelector('[data-i="'+b.dataset.i+'"]')?.focus({preventScroll:true});return;}
  hidden=k==='hide';try{localStorage.setItem(KEY,hidden?'1':'0');}catch{}draw();box.querySelector('[data-qguide]')?.focus({preventScroll:true});
 });
 const before=render;render=function(){before();draw();};
 /* A geração por IA redesenha só a área principal: acompanha essas mudanças. */
 let wait=0;new MutationObserver(()=>{clearTimeout(wait);wait=setTimeout(()=>{if(!box.contains(document.activeElement))draw();},120);}).observe(main,{childList:true,subtree:true});
 main.addEventListener('focusout',e=>{if(e.target.matches?.('input,textarea,select'))setTimeout(()=>{if(!box.contains(document.activeElement))draw();},150);});
 main.addEventListener('change',()=>setTimeout(draw,150));
 /* Tela mais limpa: um só aviso no topo e a importação de prova pronta como caminho secundário. */
 const intro=document.querySelector('.introbar'),use=document.querySelector('.dc-usebar > span');if(intro&&use){use.textContent='Os rascunhos ficam neste navegador. Exporte uma cópia para não perdê-los.';intro.remove();}
 const css=document.createElement('style');css.textContent=`
 .dc15-q-layout{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:18px;align-items:start}.dc15-q-layout.no-guide{display:flex;flex-direction:column-reverse;gap:8px;align-items:stretch}.dc15-q-layout>main{min-width:0;width:100%}
 #dc15QGuide{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto;border:1px solid #9fd0c8;border-top:5px solid #007e86;background:#f2fbf9;border-radius:14px;padding:14px 16px;color:#17324a}
 .no-guide #dc15QGuide{position:static;border:0;background:none;padding:0;overflow:visible}
 #dc15QGuide h3{margin:4px 0 0;font-size:1.1rem}#dc15QGuide p{margin:8px 0;line-height:1.5}#dc15QGuide ul{padding-left:18px;margin:6px 0}#dc15QGuide ul li{margin:6px 0;font-size:.92rem;line-height:1.45}
 #dc15QGuide details{border:0;padding:0;margin:10px 0;background:none}#dc15QGuide summary{cursor:pointer;font-weight:700;color:#0a5a61;padding:6px 0}
 .dc15-guide-head{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}#dc15QGuide .dc15-guide-head button{padding:5px 9px;font-size:.8rem;min-height:34px}
 .dc15-guide-tag{font-size:.73rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#0a5a61}.dc15-guide-actions{display:flex;flex-wrap:wrap;gap:8px}
 .dc15-guide-steps{list-style:none;margin:12px 0 0;padding:10px 0 0;border-top:1px solid #cfe5e1}.dc15-guide-steps li{margin:2px 0}
 #dc15QGuide .dc15-guide-steps button{width:100%;display:flex;gap:9px;align-items:center;text-align:left;border:0;box-shadow:none;background:transparent;padding:6px 7px;min-height:38px;font-weight:600;color:#3b5368}#dc15QGuide .dc15-guide-steps button[aria-current]{background:#dff2ef;color:#0b3f45}
 .dc15-guide-steps b{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:.8rem;border:1.5px solid #8fa6b7;background:#fff}.dc15-guide-steps .done b{background:#14724d;border-color:#14724d;color:#fff}.dc15-guide-steps .now b{border-color:#007e86;color:#00656c;border-width:2px}
 .dc15-question-import{background:transparent!important;border-style:dashed!important;padding:9px 14px!important}.dc15-question-import .dc15-import-main{background:#fff;color:#174d92;border:1px solid #9db7d4;box-shadow:none}.dc15-question-import .dc15-import-main:hover{background:#eaf2fb;color:#123c73}
 .dc15-q-layout .qp-format-grid{grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}.dc15-q-layout .qp-format{min-width:0;flex-wrap:wrap}
 .sr-only,.dc15-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 @media(max-width:600px){.dc15-question-import p,#questions .qwrap>.row h2+p{display:none}}
 @media(max-width:1080px){.dc15-q-layout{display:flex;flex-direction:column-reverse;align-items:stretch}#dc15QGuide{position:static;max-height:none}.dc15-guide-steps{display:flex;gap:4px;justify-content:space-between}.dc15-guide-steps li{margin:0}#dc15QGuide .dc15-guide-steps button{font-size:0;gap:0;justify-content:center;padding:6px;min-width:42px;min-height:42px}.dc15-guide-steps b{font-size:.85rem;width:28px;height:28px}}
 @media print{#dc15QGuide{display:none!important}.dc15-q-layout{display:block}}`;document.head.append(css);
 render();window.DC15QuestionGuide=Object.freeze({state,steps:STEPS.length});
})();

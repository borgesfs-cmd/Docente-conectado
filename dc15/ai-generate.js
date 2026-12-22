/* Questões com a IA do sistema: elaborar, resolver sem gabarito, criticar e reescrever. */
(() => {
 'use strict';
 const s=v=>String(v??'').trim(),L='ABCDE',R=['I','II','III','IV'];
 const count=t=>s(t).split(/\s+/).filter(Boolean).length;
 const norm=x=>s(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const FORMATS=[['variado','Variar os formatos (recomendado)'],['unica','Situação-problema com resposta única'],['afirmativas','Avaliar afirmações I a IV'],['assercao','Asserção e razão (PORQUE)']];
 const cycle=['unica','afirmativas','unica','assercao'];
 const topics=e=>s(e.content).split(/\n|;|,(?=\s)|\.(?=\s)/).map(s).filter(x=>x.length>3);
 const dot=t=>/[.!?]$/.test(s(t))?s(t):s(t)+'.';
 const br=v=>Number(v).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2});
 /* Sequência equilibrada de gabaritos, sorteada pelo sistema e não pela IA. */
 function keys(n,options){const out=[];while(out.length<n){const bag=[...Array(options).keys()];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}if(out.length&&bag[0]===out.at(-1))bag.push(bag.shift());out.push(...bag);}return out.slice(0,n);}
 function plan(e){
  const c=qpConfig(e),xs=topics(e),out=[],kinds=[...Array(c.counts.objective).fill('Objetiva'),...Array(c.counts.discursive).fill('Discursiva'),...Array(c.counts.case).fill('Estudo de caso')];
  const n=DC15Paste.optionCount(e),k=keys(c.counts.objective,n),dif=['Média','Fácil','Difícil'];
  kinds.forEach((tipo,i)=>out.push({tipo,formato:tipo==='Objetiva'?(e.itemFormat&&e.itemFormat!=='variado'?e.itemFormat:cycle[i%4]):'discursiva',tema:xs.length?xs[i%xs.length]:'',bloom:c.bloom[i%c.bloom.length]||3,dificuldade:c.difficulty==='Variada'?dif[i%3]:c.difficulty,alternativas:n,posicao:tipo==='Objetiva'?k[i]:0}));
  return out;
 }
 const names=set=>{const xs=[...set].sort().map(i=>R[i]);return xs.length===1?xs[0]:xs.slice(0,-1).join(', ')+' e '+xs.at(-1);};
 function combos(truth,n,pos){
  const T=new Set(truth.map((v,i)=>v?i:-1).filter(i=>i>=0)),all=[];
  for(let m=1;m<15;m++){const S=new Set([0,1,2,3].filter(i=>m>>i&1));const diff=[0,1,2,3].filter(i=>S.has(i)!==T.has(i)).length;if(diff)all.push({S,score:diff*2+Math.abs(S.size-T.size)*3+(S.size===1?4:0)});}
  all.sort((a,b)=>a.score-b.score||names(a.S).localeCompare(names(b.S)));
  const wrong=all.slice(0,n-1).map(x=>x.S).sort((a,b)=>a.size-b.size||names(a).localeCompare(names(b)));wrong.splice(Math.min(pos,n-1),0,T);
  return {list:wrong.map(S=>names(S)+'.'),index:Math.min(pos,n-1),sets:wrong};
 }
 const REL=['As asserções I e II são proposições verdadeiras, e a II é uma justificativa correta da I.','As asserções I e II são proposições verdadeiras, mas a II não é uma justificativa correta da I.','A asserção I é uma proposição verdadeira, e a II é uma proposição falsa.','A asserção I é uma proposição falsa, e a II é uma proposição verdadeira.','As asserções I e II são proposições falsas.'];
 /* Converte a resposta da IA em questão do banco; o gabarito é calculado, não copiado. */
 function toRow(raw,spec,points,model){
  const FIXED={afirmativas:'Considerando a situação descrita, avalie as afirmações a seguir.',assercao:'Considerando a situação descrita, avalie as asserções a seguir e a relação proposta entre elas.',discursiva:'Com base na situação descrita, faça o que se pede nos itens a seguir.'};
  if(FIXED[spec.formato])raw.comando=FIXED[spec.formato];
  raw.enunciado=s(raw.enunciado).replace(/\s*(?:Considerando|Com base|A partir|Diante|Tendo em vista)[^.?!]*[,:]?$/i,m=>/[.?!]$/.test(m)?m:'').trim();
  const base={tipo:spec.tipo,tema:(s(raw.tema)||spec.tema).slice(0,180),competencia:s(raw.competencia),bloom:spec.bloom,dificuldade:spec.dificuldade,baseDificuldade:s(raw.baseDificuldade).slice(0,1800),conteudosNecessarios:s(raw.conteudosNecessarios).slice(0,1800),potencialDiscriminativo:'Não estimável',baseDiscriminativa:'Depende de dados de aplicação.',pontos:points,enunciado:s(raw.enunciado),comando:s(raw.comando),fonte:'',provedorIA:'Groq',modeloIA:s(model).slice(0,160)};
  if(spec.formato==='unica'){
   const xs=raw.alternativas||[],right=xs.filter(a=>a.correta);if(xs.length!==spec.alternativas||right.length!==1)throw Error('a IA não devolveu '+spec.alternativas+' alternativas com uma única correta');
   const list=xs.filter(a=>!a.correta);list.splice(spec.posicao,0,right[0]);
   return {...base,alternativas:list.map(a=>dot(s(a.texto).replace(/^[A-E][).]\s*/,''))),gabarito:L[spec.posicao],justificativa:[s(raw.justificativa),s(right[0].explicacao)].filter((v,i,a)=>v&&a.indexOf(v)===i).join('\n'),distratores:list.map((a,i)=>a.correta?'':L[i]+') Equívoco: '+dot(a.erroConceitual)+' '+s(a.explicacao)).filter(Boolean).join('\n')};
  }
  if(spec.formato==='afirmativas'){
   const xs=raw.afirmativas||[];if(xs.length!==4)throw Error('a IA não devolveu 4 afirmações');const truth=xs.map(a=>a.verdadeira),n=truth.filter(Boolean).length;if(n<1||n>3)throw Error('as afirmações precisam misturar verdadeiras e falsas');
   const c=combos(truth,spec.alternativas,spec.posicao);
   return {...base,enunciado:base.enunciado+'\n'+base.comando+'\n'+xs.map((a,i)=>R[i]+'. '+dot(s(a.texto).replace(/^(?:I{1,3}|IV)[.)]\s*/,''))).join('\n'),comando:'É correto apenas o que se afirma em',alternativas:c.list,gabarito:L[c.index],justificativa:s(raw.justificativa),distratores:xs.map((a,i)=>'Afirmação '+R[i]+' ('+(a.verdadeira?'verdadeira':'falsa')+'): '+s(a.explicacao)).join('\n')};
  }
  if(spec.formato==='assercao'){
   const a=raw.assercaoI,b=raw.assercaoII;if(!a||!b)throw Error('a IA não devolveu as duas asserções');
   const k=a.verdadeira?(b.verdadeira?(raw.segundaJustificaPrimeira?0:1):2):(b.verdadeira?3:4);if(k>=spec.alternativas)throw Error('as duas asserções ficaram falsas');
   return {...base,enunciado:base.enunciado+'\n'+base.comando+'\nI. '+dot(a.texto)+'\nPORQUE\nII. '+dot(b.texto),comando:'A respeito dessas asserções, assinale a opção correta.',alternativas:REL.slice(0,spec.alternativas),gabarito:L[k],justificativa:s(raw.justificativa),distratores:'Asserção I ('+(a.verdadeira?'verdadeira':'falsa')+'): '+s(a.explicacao)+'\nAsserção II ('+(b.verdadeira?'verdadeira':'falsa')+'): '+s(b.explicacao)};
  }
  const xs=(raw.itens||[]).slice(0,4);if(xs.length<2)throw Error('a questão discursiva precisa de dois itens');
  const cents=Math.round(points*100),each=Math.floor(cents/xs.length),vals=xs.map((_,i)=>(i===xs.length-1?cents-each*(xs.length-1):each)/100);
  return {...base,comando:base.comando+'\n'+xs.map((x,i)=>'abcd'[i]+') '+dot(s(x.tarefa).replace(/^[a-d][).]\s*/i,''))+' (valor: '+br(vals[i])+(vals[i]<2?' ponto)':' pontos)')).join('\n'),respostaEsperada:xs.map((x,i)=>'abcd'[i]+') '+s(x.padraoResposta)).join('\n'),rubrica:xs.map((x,i)=>'abcd'[i]+') Total ('+br(vals[i])+'): '+s(x.pontuacaoTotal)+'\nParcial: '+s(x.pontuacaoParcial)+'\nNula: '+s(x.pontuacaoNula)).join('\n')};
 }
 /* Verificações objetivas que não dependem de outra IA. */
 function lint(raw,spec){
  const out=[],n=count(raw.enunciado),min=100;
  if(n<min)out.push('O enunciado tem só '+n+' palavras. Desenvolva a situação com contexto, sequência de fatos e dados observáveis.');
  if(spec.formato==='unica'){
   const xs=raw.alternativas||[],right=xs.find(a=>a.correta),wrong=xs.filter(a=>!a.correta);
   if(right&&wrong.length){const w=wrong.map(a=>count(a.texto)),k=count(right.texto),max=Math.max(...w);if(k>max*1.2&&k-max>3)out.push('A alternativa correta é visivelmente mais longa que as demais. Iguale a extensão e o nível de detalhe.');if(Math.min(...w)<6)out.push('Há distrator curto demais. Todos devem ser proposições completas, com 12 a 32 palavras.');if(Math.min(...w,k)*2.2<Math.max(...w,k))out.push('As alternativas têm extensões muito diferentes. Equilibre-as.');}
   const abs=/\b(sempre|nunca|jamais|totalmente|exclusivamente|qualquer|impossível)\b/i,bad=wrong.filter(a=>abs.test(a.texto)&&!(right&&abs.test(right.texto)));if(bad.length)out.push('Retire termos absolutos dos distratores: '+bad.map(a=>'“'+a.texto.match(abs)[0]+'”').join(', ')+'.');
   if(xs.some(a=>/todas as (?:anteriores|alternativas)|nenhuma das/i.test(a.texto)))out.push('Não use “todas” ou “nenhuma das anteriores”.');
   if(new Set(xs.map(a=>norm(a.texto))).size<xs.length)out.push('Há alternativas repetidas.');
   if(wrong.some(a=>count(a.explicacao)<10||count(a.erroConceitual)<3))out.push('Explique em cada distrator o equívoco conceitual e por que está errado neste caso.');
  }
  if(spec.formato==='afirmativas'){const xs=raw.afirmativas||[];if(xs.some(a=>count(a.texto)<10))out.push('Há afirmação curta demais. Cada uma deve ser uma proposição completa sobre a situação.');const w=xs.map(a=>count(a.texto));if(Math.max(...w)>2.2*Math.min(...w))out.push('Equilibre a extensão das afirmações.');}
  if(spec.formato==='discursiva'&&(raw.itens||[]).some(x=>count(x.padraoResposta)<35))out.push('Desenvolva o padrão de resposta de cada item, com os elementos obrigatórios e as respostas alternativas aceitáveis.');
  if(/\?\s*$/.test(s(raw.enunciado)))out.push('O enunciado termina com uma pergunta, que se repete no comando. Termine-o com um fato ou dado da situação.');
  if(!/[?:.,]$/.test(s(raw.comando))&&spec.formato!=='unica')out.push('Complete o comando.');
  return out;
 }
 const text=row=>row.enunciado+'\n\n'+row.comando+(row.alternativas?'\n'+row.alternativas.map((a,i)=>L[i]+') '+a).join('\n'):'');
 function context(e,spec,limit=4200){
  const focus=[spec.tema,e.content].join(' '),mats=DC15Materials.active(e);
  const material=[mats.length?DC15Materials.excerpt({...e,content:focus},limit):'',s(dcPDFReference(e).text)?DC15Materials.relevant(dcPDFReference(e).text,focus,1500):''].filter(Boolean).join('\n').slice(0,limit);
  return {curso:s(e.course).slice(0,120),disciplina:s(e.discipline).slice(0,180),periodo:s(e.period).slice(0,80),tema:spec.tema.slice(0,500),conteudos:s(e.content).slice(0,1500),competencias:s(e.competencies).slice(0,1200),orientacoes:s(qpConfig(e).notes).slice(0,900),material,formato:spec.formato,bloom:spec.bloom,dificuldade:spec.dificuldade,alternativas:spec.alternativas,estudoDeCaso:spec.tipo==='Estudo de caso'};
 }
 async function make(e,spec,points,avoid,{progress,signal,run=window.dc15Task,seed=null,wish=''}={}){
  const opt={progress,signal};let raw=seed,model='',report=null,row=null,problems=wish?['Pedido do professor: '+wish]:[];
  const ask=async(task,extra={})=>{const d=await run(task,{...context(e,spec,task==='refinar'?2200:4200),evitar:avoid.slice(-10),...extra},opt);model=d.model;return d.result;};
  if(!raw){progress('Elaborando a situação e as opções');raw=await ask('elaborar');}
  const build=()=>{try{return toRow(raw,spec,points,model);}catch(err){problems.push(err.message[0].toUpperCase()+err.message.slice(1)+'.');return null;}};
  if(!wish){row=build();problems.push(...lint(raw,spec));}
  for(let round=0;round<3;round++){
   if(row){
    progress(round?'Conferindo a versão reescrita':'Outro modelo resolve a questão sem ver o gabarito');
    try{
     const d=await run('revisar',{...context(e,spec,0),material:'',questao:text(row).slice(0,6500),autor:model},opt),v={...d.result,errosConceituais:(d.result.errosConceituais||[]).filter(x=>!/\b(?:alternativas?|op[çc][ãa]o|distrator(?:es)?|letra) ?[A-E]?\b|afirma[çc][ãa]o (?:I{1,3}|IV)\b/i.test(x))},objective=spec.tipo==='Objetiva';
     const agree=!objective||v.respostaCorreta===row.gabarito,serious=v.problemas.filter(x=>x.gravidade==='alta'||(x.gravidade==='media'&&!round));
     report={agree,answer:v.respostaCorreta,model:d.model,rounds:round,notes:v.problemas.filter(x=>x.gravidade!=='baixa').map(x=>x.ponto+' '+x.sugestao)};
     if(v.exigeAnalise===false)problems.push('A questão se resolve só com a definição, sem analisar o caso. Tire os termos técnicos do caso e exija integrar pelo menos dois dados.');
     if(v.casoVerossimil===false)problems.push('O caso é inverossímil. Troque por uma situação comum na prática profissional ou no cotidiano.');
     problems.push(...(v.errosConceituais||[]).map(x=>'Erro conceitual apontado: '+x));
     report.concept=(v.errosConceituais||[]).length+(v.casoVerossimil===false)+(v.exigeAnalise===false);report.notes.unshift(...(v.errosConceituais||[]).map(x=>'Confira o conceito: '+x));
     if(!agree)problems.push('Um revisor resolveu a questão e respondeu '+v.respostaCorreta.replace(/_/g,' ')+', mas o gabarito é '+row.gabarito+'. Raciocínio dele: '+v.raciocinio);
     problems.push(...serious.map(x=>x.ponto+' '+x.sugestao),...(round?[]:v.alternativasFracas.filter(x=>x.letra!==row.gabarito||!objective).map(x=>'Alternativa '+x.letra+' fraca: '+x.motivo)));
    }catch(err){if(signal?.aborted||err.limit)throw err;report={agree:null,rounds:round,notes:[]};}
   }
   if(!problems.length||round===2||(round===1&&report?.agree!==false&&!report?.concept))break;
   progress('Reescrevendo: enunciado e distratores');
   raw=await ask('refinar',{questao:JSON.stringify(raw).slice(0,6500),problemas:problems.map(x=>x.slice(0,500)).slice(0,14)});
   problems=[];const again=build();if(!again)throw Error('A IA não chegou a uma versão válida. Tente de novo.');row=again;const left=lint(raw,spec);report={agree:null,rounds:round+1,notes:left};
  }
  if(!row)throw Error('A IA não chegou a uma versão válida. Tente de novo.');
  DC15Bank.validateRow(row);return {row,raw,spec,report:{...report,words:count(raw.enunciado)}};
 }

 let job=null;
 const drafts=e=>Array.isArray(e.aiQuestions)?e.aiQuestions:(e.aiQuestions=[]);
 function share(e){const n=qpTotal(qpConfig(e)),t=Number(String(e.target??'').replace(',','.'));if(!(t>0)||!n)return 1;return Math.floor(t/n*100)/100;}
 function verdict(d){
  const r=d.report||{},ok=d.spec.tipo==='Objetiva';
  if(r.agree===true&&r.concept)return '<p class="dc15-verdict bad"><strong>O revisor ainda aponta fragilidade nesta questão.</strong> Veja os pontos para conferir, peça para reescrever ou descarte.</p>';
  if(r.agree===true)return '<p class="dc15-verdict ok"><strong>'+(ok?'Gabarito confirmado por outro modelo, que resolveu a questão sem vê-lo.':'Revisada por outro modelo.')+'</strong> Enunciado com '+r.words+' palavras'+(r.rounds?'; reescrita '+(r.rounds>1?'duas vezes':'uma vez')+' após crítica':'')+'.</p>';
  if(r.agree===false)return '<p class="dc15-verdict bad"><strong>Atenção: outro modelo chegou a '+(L.includes(r.answer)?'outra resposta ('+esc(r.answer)+')':'mais de uma resposta possível ou a nenhuma')+'.</strong> Confira o gabarito com cuidado ou peça para reescrever.</p>';
  return '<p class="dc15-verdict"><strong>A versão final não passou pela segunda conferência.</strong> Redobre a sua revisão.</p>';
 }
 function cardOf(d,i,e){
  const q=d.row,saved=!!d.saved;
  return '<article class="dc15-paste-card"><h4>'+(saved?'Questão '+(i+1)+' · já guardada':'<label class="check"><input type="checkbox" data-dc15-gen-pick="'+i+'"'+(d.report?.agree===false||d.report?.concept?'':' checked')+'> Questão '+(i+1)+' · '+esc(q.tipo)+' · '+esc(DC15Paper.points(q.pontos))+'</label>')+'</h4>'+verdict(d)+'<p class="paper-copy">'+esc(q.enunciado)+'</p><p class="paper-copy"><strong>'+esc(q.comando)+'</strong></p>'+(q.alternativas?'<ol type="A">'+q.alternativas.map((a,j)=>'<li'+(L[j]===q.gabarito?' class="dc15-draft-correct"':'')+'>'+esc(a)+(L[j]===q.gabarito?' <strong>— gabarito</strong>':'')+'</li>').join('')+'</ol>':'')+
   '<details><summary>'+(q.alternativas?'Justificativa e análise dos distratores':'Padrão de resposta e critérios')+'</summary><p class="paper-copy">'+esc(q.justificativa||q.respostaEsperada||'')+'</p><p class="paper-copy">'+esc(q.distratores||q.rubrica||'')+'</p></details>'+
   (d.report?.notes?.length?'<details><summary>Pontos para você conferir ('+d.report.notes.length+')</summary><ul>'+d.report.notes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>':'')+
   (saved?'':'<div class="dc15-rewrite"><label for="dc15Wish'+i+'">O que mudar nesta questão?</label><input id="dc15Wish'+i+'" maxlength="450" placeholder="Ex.: usar um caso em escola; deixar o distrator C mais próximo do correto"><button type="button" data-dc15-gen="rewrite" data-i="'+i+'" '+(job?'disabled':'')+'>Reescrever</button><button type="button" data-dc15-gen="drop" data-i="'+i+'" '+(job?'disabled':'')+'>Descartar</button></div>')+'</article>';
 }
 function card(e){
  const xs=drafts(e),total=qpTotal(qpConfig(e)),busy=job?.exam===e.id,open=xs.filter(x=>!x.saved).length;
  return '<section class="card dc15-ai-cycle" id="dc15Gen"><h3>Gerar as questões com a IA do sistema</h3><p>Cada questão passa por três etapas: elaboração, resolução por outro modelo que não vê o gabarito e reescrita do que estiver fraco. Nada entra na prova sem a sua conferência.</p>'+
   (window.dc15TaskAvailable?.()?'':'<p class="notice warn">A IA do sistema funciona no site docente-conectado.vercel.app. Aqui, use a sua própria IA, logo abaixo.</p>')+
   '<div class="actions">'+(busy?'<button type="button" data-dc15-gen="stop">Interromper</button>':'<button type="button" class="primary" data-dc15-gen="start">'+(xs.length?'Gerar mais '+total:'Gerar '+total)+' questão(ões)</button>')+'<button type="button" data-step="0">Ajustar o pedido</button></div><p id="dc15GenStatus" role="status" aria-live="polite">'+esc(busy?job.message:job?'Há uma geração em andamento em outra avaliação.':'')+'</p>'+(busy?'<progress max="'+job.total+'" value="'+job.done+'" aria-label="Progresso"></progress>':'')+
   '<div id="dc15GenList">'+xs.map((d,i)=>cardOf(d,i,e)).join('')+'</div>'+(open?'<div class="actions"><button type="button" class="primary" data-dc15-gen="save">Guardar as questões marcadas</button></div>':'')+'</section>';
 }
 function say(m){if(job)job.message=m;const el=$('dc15GenStatus');if(el&&(!job||job.exam===exam()?.id))el.textContent=m;}
 const refresh=()=>{if(step===1&&$('dc15Gen')){const wishes=[...document.querySelectorAll('[id^=dc15Wish]')].map(x=>[x.id,x.value]),picks=[...document.querySelectorAll('[data-dc15-gen-pick]')].map(x=>[x.dataset.dc15GenPick,x.checked]);$('dc15Gen').outerHTML=card(exam());for(const [id,v] of wishes)if($(id))$(id).value=v;for(const [i,v] of picks){const x=document.querySelector('[data-dc15-gen-pick="'+i+'"]');if(x)x.checked=v;}}};
 async function start(){
  const e=exam();if(job||!e)return;const specs=plan(e),points=share(e),ctl=new AbortController();
  if(specs.length>10&&!confirm('São '+specs.length+' questões, com até quatro consultas à IA em cada uma. O limite gratuito diário é compartilhado entre os professores e pode acabar antes. Continuar?'))return;
  job={exam:e.id,total:specs.length,done:0,message:'Começando…',ctl};refresh();const failed=[];
  try{
   for(let i=0;i<specs.length;i++){
    const tag='Questão '+(i+1)+' de '+specs.length+': ',avoid=[...e.items.map(q=>q.stem),...drafts(e).map(d=>d.row.enunciado)].map(x=>s(x).slice(0,220));
    try{const d=await make(e,specs[i],points,avoid,{signal:ctl.signal,progress:m=>say(tag+m+'…')});drafts(e).push(d);persist();}
    catch(err){if(ctl.signal.aborted||err.limit)throw err;failed.push(i+1);}
    job.done=i+1;refresh();
   }
   const msg=failed.length?'Concluído. Não foi possível gerar '+failed.length+' questão(ões); clique para tentar outra vez.':'Questões prontas para a sua conferência.';job=null;refresh();say(msg);
  }catch(err){job=null;refresh();say(err.message+(drafts(e).length?' As questões já prontas foram mantidas.':''));}
 }
 async function rewrite(i){
  const e=exam(),d=drafts(e)[i],wish=s($('dc15Wish'+i)?.value);if(!d||job)return;if(!wish){$('dc15Wish'+i).focus();say('Escreva o que deseja mudar na questão '+(i+1)+'.');return;}
  const ctl=new AbortController();job={exam:e.id,total:1,done:0,message:'Reescrevendo a questão '+(i+1)+'…',ctl};refresh();
  try{const n=await make(e,d.spec,d.row.pontos,[],{signal:ctl.signal,seed:d.raw,wish,progress:m=>say('Questão '+(i+1)+': '+m+'…')});drafts(e)[i]=n;persist();job=null;refresh();say('Questão '+(i+1)+' reescrita. Confira.');}
  catch(err){job=null;refresh();say(err.message+' A versão anterior foi mantida.');}
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-dc15-gen]');if(!b)return;const a=b.dataset.dc15Gen,e=exam(),i=Number(b.dataset.i);
  if(a==='open'){if(qpGeneratePrompt()){start();$('dc15Gen')?.scrollIntoView({block:'start'});}return;}
  if(a==='start')start();if(a==='stop')job?.ctl.abort();if(a==='rewrite')rewrite(i);
  if(a==='drop'&&!job&&confirm('Descartar esta questão?')){drafts(e).splice(i,1);persist();refresh();}
  if(a==='save'){
   try{const xs=drafts(e).filter((d,k)=>!d.saved&&document.querySelector('[data-dc15-gen-pick="'+k+'"]')?.checked);const n=DC15Bank.append(xs.map(d=>DC15Bank.validateRow(d.row)));xs.forEach(d=>d.saved=true);dcProof(e).sourceMode='bank';persist();if(!job)e.aiQuestions=drafts(e).filter(d=>!d.saved);persist();step=2;render();toast(n+' questão(ões) guardada(s). Falta a sua conferência.');}
   catch(err){say(err.message);}
  }
 });
 document.addEventListener('change',ev=>{if(ev.target?.id==='dc15ItemFormat'){exam().itemFormat=ev.target.value;persist();}});
 const viewBefore=qpPromptView;
 qpPromptView=function(e){
  const html=viewBefore(e);if(qpModeNeedsSource(qpConfig(e))||!e.generatedPrompt)return html;
  return card(e)+'<details class="dc15-own-ai" '+(window.dc15TaskAvailable?.()?'':'open')+'><summary>Prefere usar a sua própria IA? Copie o pedido e cole a resposta</summary>'+html+'</details>';
 };
 const prepareBefore=qpPrepareView;
 qpPrepareView=function(e){
  let html=prepareBefore(e);if(qpModeNeedsSource(qpConfig(e)))return html;
  html=html.replace(/<section class="card dc15-local-question"[\s\S]*?<\/section>\s*(?:<details[\s\S]*?<\/details>[\s\S]*?)?<\/section>/,'').replace(/<section class="card dc15-local-question"[\s\S]*?<\/section>/,'');
  return html.replace(/<button type="button" class="primary" data-qp-generate>([\s\S]*?)<\/button>/,(m,t)=>'<button type="button" data-qp-generate>'+t+'</button><button type="button" class="primary" data-dc15-gen="open">Gerar questões com IA</button>');
 };
 const renderBefore=render;
 render=function(){
  renderBefore();const e=exam();if(!e)return;const grid=$('qMain')?.querySelector('.qp-format-grid');
  if(grid&&qpConfig(e).counts.objective>0)grid.insertAdjacentHTML('afterend','<div class="field"><label for="dc15ItemFormat">Formato das questões objetivas (IA do sistema)</label><select id="dc15ItemFormat">'+FORMATS.map(([v,t])=>'<option value="'+v+'" '+((e.itemFormat||'variado')===v?'selected':'')+'>'+t+'</option>').join('')+'</select></div>');
  const tab=$('steps')?.querySelector('[data-step="1"]');if(tab)tab.lastChild.textContent='Gerar com IA';
 };
 const css=document.createElement('style');css.textContent='.dc15-verdict{border-left:4px solid #9aa9b8;background:#f4f7fa;padding:8px 12px;border-radius:0 8px 8px 0}.dc15-verdict.ok{border-color:#27804b;background:#eaf5ee}.dc15-verdict.bad{border-color:#b91c1c;background:#fdecec}.dc15-rewrite{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid var(--line);margin-top:10px;padding-top:10px}.dc15-rewrite label{flex:1 0 100%;font-weight:600}.dc15-rewrite input{flex:1 1 240px}.dc15-own-ai{margin:14px 0}.dc15-own-ai>summary{cursor:pointer;font-weight:700;padding:12px 4px}#dc15Gen progress{width:100%;height:10px}.dc15-paste-card details{margin:6px 0}.dc15-paste-card summary{cursor:pointer;font-weight:600}';document.head.append(css);
 window.DC15Generate=Object.freeze({make,toRow,lint,combos,plan,keys});render();
})();

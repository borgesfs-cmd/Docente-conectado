/* Modelo de prova conforme o template institucional 2026/2 (Times New Roman 11,
   margens 1,5/1,5/1,5/2,5 cm, duas colunas) e discursivas no formato do Enade. */
(() => {
 'use strict';
 Object.assign(dcProofDefaults,{model:'disciplina',columns:'2',module:'',shift:'',general:'0',perception:'sim',lines:'15',aiNotice:'auto',sourceHash:''});
 const s=v=>String(v??'').trim();
 const num=v=>Number(String(v).replace(',','.'));
 const br=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:4}).format(num(v));
 const points=v=>s(v)===''||!Number.isFinite(num(v))?'':br(v)+(num(v)<2?' ponto':' pontos');
 const isAI=p=>p.model==='ai';
 const words=n=>{const u=['zero','uma','duas','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'],d=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];return n<20?u[n]:n<100?d[Math.floor(n/10)]+(n%10?' e '+u[n%10]:''):n===100?'cem':String(n);};
 const count=n=>String(n).padStart(2,'0')+' ('+words(n)+')';
 const PERCEPTION=[
  ['Qual o grau de dificuldade desta prova na parte de Formação Geral?',['Muito fácil;','Fácil;','Médio;','Difícil.']],
  ['Qual o grau de dificuldade desta prova na parte de Componente Específico?',['Muito fácil;','Fácil;','Médio;','Difícil.']],
  ['As informações/instruções fornecidas para a resolução das questões foram suficientes para resolvê-las?',['Sim, em todas elas;','Sim, na maioria delas;','Sim, somente em algumas;','Não, em nenhuma delas.']],
  ['Você se deparou com alguma dificuldade ao responder à prova. Qual?',['Desconhecimento do conteúdo;','Forma diferente de abordagens do conteúdo;','Falta de motivação para fazer a prova;','Não tive qualquer tipo de dificuldade para responder à prova.']],
  ['Considerando as questões da prova, você percebeu que:',['a maioria desses conteúdos ainda não foi ministrada;','estudou alguns desses conteúdos, mas não os aprendeu;','estudou e aprendeu muitos desses conteúdos;','estudou e aprendeu todos esses conteúdos.']]
 ];

 /* Leitura do texto da prova: “QUESTÃO 01”, “1)”, “(2,0)”, “Valor: 5,0”, itens a) b) com valor. */
 const strong=/^\s*(?:quest(?:ão|ao)\s*(discursiva)?\s*(?:n[º°.o]\s*)?|quest\.?\s+)(\d{1,3})\s*(?=[\s.·:–—)\-(]|$)[\s.·:–—)\-]*(.*)$/i;
 const bare=/^\s*(\d{1,3})\s*[.)-]\s+(.+)$/;
 const word='(?:ponto\\(s\\)|pontos?|pts?\\.?)';
 const lead=new RegExp('^\\s*\\(?\\s*(?:valor\\s*:?\\s*)?(\\d+(?:[,.]\\d+)?)\\s*'+word+'\\s*\\)?\\s*[:·–—-]?\\s*(.*)$','i');
 const tail=new RegExp('\\s*[\\[(]\\s*(?:valor\\s*:?\\s*)?(?:(\\d{1,3}[,.]\\d{1,2})|(\\d{1,3}(?:[,.]\\d{1,2})?)\\s*'+word+')\\s*[\\])]\\s*\\.?\\s*$','i');
 const only=new RegExp('^\\s*valor\\s*:\\s*(\\d+(?:[,.]\\d+)?)\\s*(?:'+word+')?\\s*\\.?\\s*$','i');
 const itemValue=new RegExp('\\(\\s*valor\\s*:\\s*(\\d+(?:[,.]\\d+)?)\\s*'+word+'\\s*\\)','gi');
 function heading(q,rest){
  let t=rest.trim();
  for(let i=0;i<3;i++){
   const m=t.match(lead);if(m&&!q.points){q.points=m[1];t=m[2].trim();continue;}
   const g=t.match(/^\(([^()]{2,60})\)\s*(.*)$/);if(!g)break;
   if(/^discursiva$/i.test(g[1]))q.open=true;else if(!q.tag)q.tag=g[1].trim();else break;t=g[2].trim();
  }
  if(/^discursiva\b/i.test(t)){q.open=true;t=t.replace(/^discursiva\s*[:–—-]*\s*/i,'');}
  if(!q.points){const e=t.match(tail);if(e){q.points=e[1]||e[2];t=t.slice(0,e.index).trim();}}
  if(!q.points){const v=t.match(/^valor\s*:\s*(\d+(?:[.,]\d+)?)\s*(?:pontos?)?\s*$/i);if(v){q.points=v[1];t='';}}
  if(!q.points){const v=t.match(/^(.*\S)\s*[-–—.;]?\s*\bvalor\s*:\s*(\d+(?:[.,]\d+)?)\s*(?:pontos?)?\s*\.?$/i);if(v){q.points=v[2];t=v[1];}}
  return t;
 }
 function glued(line){
  if(!/^\s*A\)/.test(line)||!/\bB\)|[.;,]B\)/.test(line))return [line];
  const cut=[0];let at=1;for(const L of 'BCDE'){let i=line.indexOf(L+')',at);while(i>0&&line[i-1]==='(')i=line.indexOf(L+')',i+2);if(i<0)break;cut.push(i);at=i+2;}
  return cut.length<3?[line]:cut.map((c,i)=>line.slice(c,cut[i+1]).trim());
 }
 dcProLines=function(text){
  const lines=String(text||'').replace(/\r\n?/g,'\n').split('\n').flatMap(glued),has=lines.some(l=>strong.test(l));
  const out=[],intro=[];let q=null;
  const nextStrong=i=>{for(let j=i+1;j<lines.length;j++){const m=lines[j].match(strong);if(m)return Number(m[2]);}return Infinity;};
  lines.forEach((line,i)=>{
   const a=line.match(strong),b=!a&&line.match(bare);
   if(a||(b&&(!has||(Number(b[1])===(q?q.num:0)+1&&Number(b[1])<nextStrong(i)&&nextStrong(i)!==Infinity)))){
    q={num:Number(a?a[2]:b[1]),points:'',tag:'',open:!!a?.[1],lines:[],alts:[]};out.push(q);
    const rest=heading(q,a?a[3]:b[2]);if(rest)q.lines.push(rest);return;
   }
   if(!q){intro.push(line);return;}
   const v=line.match(only);if(v&&!q.points){q.points=v[1];return;}
   const o=line.match(/^\s*\(?([A-Ea-e])[).]\s+(.+)$/)||line.match(/^\s*([A-E])\)(\S.*)$/);
   if(o){q.alts.push({label:o[1].toUpperCase(),raw:line.trim(),lines:[o[2]]});return;}
   (q.alts.length?q.alts.at(-1).lines:q.lines).push(line);
  });
  for(const x of out){
   const all=[...x.lines,...x.alts.flatMap(a=>a.lines)].join('\n'),vals=[...all.matchAll(itemValue)].map(m=>num(m[1]));
   if(vals.length)x.open=true;
   if(vals.length&&!x.points)x.points=String(Number(vals.reduce((n,v)=>n+v,0).toFixed(4)));
   if(x.open&&x.alts.length){for(const a of x.alts)x.lines.push(a.raw,...a.lines.slice(1));x.alts=[];}
   for(const a of x.alts)delete a.raw;
  }
  return {intro:intro.join('\n').trim(),items:out};
 };

 /* Desenho em HTML (prévia e impressão). */
 const statement=/^\s*(?:I{1,3}|IV|VI{0,3}|IX|X)\s*[.)–-]\s*\S/;
 /* Formatação trazida do Word: a linha é achada pelo texto e pela ordem em que se repete. */
 let RICH=null;const clamp=(v,a,b)=>Math.min(b,Math.max(a,Number(v)||0)),mm=t=>(t/56.7).toFixed(1)+'mm';
 function richStart(e){const m=new Map();for(const x of Array.isArray(e?.paperRich)?e.paperRich.slice(0,6000):[])if(x&&typeof x.t==='string'&&typeof x.k==='string')m.set(x.k+'#'+Number(x.o),x);RICH={m,seen:new Map()};}
 function richFind(l){if(!RICH?.m.size)return null;const k=DC15Word.lineKey(l),o=RICH.seen.get(k)||0;RICH.seen.set(k,o+1);return RICH.m.get(k+'#'+o)||null;}
 const TAGS=[[1,'strong'],[2,'em'],[4,'u'],[32,'s'],[8,'sup'],[16,'sub']];
 function styled(l,runs,full=l,eq=null){
  const from0=full.indexOf(l);if(Array.isArray(eq)&&eq.length&&from0>=0){let at=from0,out='';const end=from0+l.length;for(const [a,n,t] of eq){if(!(a>=at&&a+n<=end)||!Array.isArray(t))continue;out+=slice(full,runs,at,a)+DC15Math.html(t,a===from0&&n===l.length);at=a+n;}return out+slice(full,runs,at,end);}
  return plainStyled(l,runs,full);
 }
 const slice=(full,runs,a,b)=>{if(b<=a)return '';if(!Array.isArray(runs))return esc(full.slice(a,b));let at=0;const cut=[];for(const r of runs){const n=Number(r?.[0])||0,s=Math.max(a,at),e=Math.min(b,at+n);at+=n;if(e>s)cut.push([e-s,r[1]]);}return plainStyled(full.slice(a,b),cut);};
 function plainStyled(l,runs,full=l){
  const from=Array.isArray(runs)?full.indexOf(l):-1;if(from<0)return esc(l);let at=0,out='';
  for(const r of runs){const n=Math.max(0,Number(r?.[0])||0),c=Number(r?.[1])||0,a=Math.max(from,at),b=Math.min(from+l.length,at+n);at+=n;if(b<=a)continue;const t=TAGS.filter(x=>c&x[0]).map(x=>x[1]);out+=t.map(x=>'<'+x+'>').join('')+esc(full.slice(a,b))+t.reverse().map(x=>'</'+x+'>').join('');}
  if(at<from+l.length)out+=esc(full.slice(Math.max(at,from),from+l.length));return out;
 }
 const inline=(l,key=l)=>{const x=richFind(key);return x?styled(l,x.r,x.t,x.m):esc(l);};
 function copy(text){
  /* Versos: linhas curtas seguidas, sem linha em branco entre elas, ficam juntas como no arquivo. */
  const raw=String(text||'').split(/\n/).map(l=>l.trim()),short=l=>l&&l.length<60&&!statement.test(l)&&!/^[a-e]\)|^•|^(?:texto|dispon|fonte)\b/i.test(l),next=i=>RICH?.m.size&&short(raw[i])&&short(raw[i+1])&&(short(raw[i+2])||short(raw[i-1]));
  const lines=raw.map((l,i)=>{if(!l)return null;const x=richFind(l),html=line(l,x);return {x,box:x?.b||0,html:next(i)?html.replace('class="paper-copy','class="paper-copy verse'):html};}).filter(Boolean);let out='',box=0;
  for(const y of lines){if(y.box!==box){if(box)out+='</div>';if(y.box)out+='<div class="exam-box">';box=y.box;}out+=y.html;}
  return out+(box?'</div>':'');
 }
 function line(l,x){
  return [l].map(l=>{
   const cls=/^PORQUE$/i.test(l)?'center':statement.test(l)||/^[a-e]\)\s/.test(l)||/^•\s/.test(l)?'hang':/^(?:dispon[ií]vel em|fonte)\s*:/i.test(l)?'source':'';
   if(!x)return '<p class="paper-copy'+(cls?' '+cls:'')+'">'+esc(l)+'</p>';
   const al={c:'center',r:'at-right',l:'at-left'}[x.a]||'',L=cls==='hang'?0:clamp(x.l,0,1250),R=clamp(x.e,0,700),F=cls==='hang'?0:clamp(x.f,-Math.min(700,L),710);
   const st=(L?'margin-left:'+mm(L)+';':'')+(R?'margin-right:'+mm(R)+';':'')+(F?'text-indent:'+mm(F)+';':'');
   return '<p class="paper-copy'+(al?' '+al:'')+(cls&&!(cls==='source'&&al)&&!(cls==='center'&&al)?' '+cls:'')+(x.s?' small':'')+'"'+(st?' style="'+st+'" data-ind="'+[L,F,R].join(',')+'"':'')+'>'+styled(l,x.r,x.t,x.m)+'</p>';
  }).join('');
 }
 const title=(n,open,tag,pts)=>'<h2><span>'+(open?'Questão discursiva ':'Questão ')+String(n).padStart(2,'0')+(tag?' ('+esc(tag)+')':'')+'</span>'+(pts?'<span class="exam-points">('+esc(pts)+')</span>':'')+'</h2>';
 const answers=p=>{const n=Math.min(40,Math.max(3,Number(p.lines)||15));return '<div class="paper-answer-space" aria-label="Espaço de resposta"><table class="answer-lines">'+Array.from({length:n},(_,i)=>'<tr><td>'+(i+1)+'</td><td></td></tr>').join('')+'</table></div>';};
 const options=xs=>xs.length?'<ul class="exam-alts">'+xs.map(([k,v,h])=>'<li><span class="exam-alt-label">'+k+')</span><span>'+(h??esc(v))+'</span></li>').join('')+'</ul>':'';
 const tagFor=(p,n)=>isAI(p)&&n<=(Number(p.general)||0)?'FORMAÇÃO GERAL':'';
 dcProBankItem=function(e,q,i,teacher){
  const p=dcProof(e),open=q.type!=='Objetiva',assets=dcAssetsFor(e,i+1).map(dcAssetFigure).join('');
  const alts=open?[]:q.alternatives.map((v,j)=>['ABCDE'[j],v.trim()]).filter(x=>x[1]);
  let key='';if(teacher){const m=dcPaperItem(q,i,true).match(/<div class="paper-key">[\s\S]*<\/div>/);if(m)key=m[0].replace('Resposta esperada:','Padrão de resposta:');}
  return '<section class="exam-item '+(open?'exam-open':'')+'">'+title(i+1,open,tagFor(p,i+1),isAI(p)?'':points(q.points))+copy(q.stem)+assets+(q.command?'<div class="exam-command">'+copy(q.command)+'</div>':'')+options(alts)+(open&&!teacher?answers(p):'')+key+'</section>';
 };
 /* Figuras e tabelas importadas ficam na posição que tinham no arquivo: [FIGURA 1], [TABELA 1]. */
 const slot=/^\s*\[((?:FIGURA|TABELA) \d+)\]\s*$/;
 function placed(a){
  if(a.type!=='table'){const w=clamp(a.mm,0,180);return dcAssetFigure(a).replace('<img ','<img '+(w>=8?'style="width:min(100%,'+w+'mm)" data-mm="'+w+'" ':'')).replace('class="exam-figure"','class="exam-figure'+({r:' at-right',l:' at-left'}[a.align]||'')+'"');}
  const hide=new Set(),span=new Map(),fx=new Map((Array.isArray(a.fx)?a.fx:[]).map(x=>[x[0]+','+x[1],x]));
  for(const [r,c,h,w] of Array.isArray(a.merge)?a.merge:[]){span.set(r+','+c,[clamp(h,1,45),clamp(w,1,8)]);for(let i=0;i<h;i++)for(let j=0;j<w;j++)if(i||j)hide.add((r+i)+','+(c+j));}
  return '<figure class="exam-table-figure"><div class="exam-table-wrap"><table class="exam-table exam-table-source" data-cols="'+a.rows[0].length+'">'+a.rows.map((r,i)=>'<tr>'+r.map((v,j)=>{const k=i+','+j;if(hide.has(k))return '';const s=span.get(k),t=a.head&&!i?'th':'td';return '<'+t+(s?.[0]>1?' rowspan="'+s[0]+'"':'')+(s?.[1]>1?' colspan="'+s[1]+'"':'')+'>'+styled(v,fx.get(k)?.[2],v,fx.get(k)?.[3])+'</'+t+'>';}).join('')+'</tr>').join('')+'</table></div></figure>';
 }
 function flow(text,assets){
  let out='',buf=[];const flush=()=>{out+=copy(buf.join('\n'));buf=[];};
  for(const l of String(text||'').split('\n')){const m=l.match(slot);if(!m){buf.push(l);continue;}flush();const a=assets.find(x=>x.ref===m[1]);if(a)out+=placed(a);}
  flush();return out;
 }
 const refs=text=>[...String(text||'').matchAll(/^\s*\[((?:FIGURA|TABELA) \d+)\]\s*$/gm)].map(m=>m[1]);
 dcProText=function(e,p,teacher=false){
  richStart(e);try{return proText(e,p,teacher);}finally{RICH=null;}
 };
 function proText(e,p,teacher){
  const r=dcProLines(p.body),intro=r.intro?'<div class="exam-intro">'+copy(r.intro)+'</div>':'';
  return intro+r.items.map(q=>'<section class="exam-item '+(q.open?'exam-open':'')+'">'+title(q.num,q.open,q.tag||tagFor(p,q.num),isAI(p)?'':points(q.points))+(()=>{const xs=dcAssetsFor(e,q.num),used=refs([...q.lines,...q.alts.flatMap(a=>a.lines)].join('\n')),late=q.alts.flatMap(a=>a.lines.filter(l=>slot.test(l)));return flow(q.lines.join('\n'),xs)+xs.filter(a=>!a.ref||!used.includes(a.ref)).map(a=>a.ref?placed(a):dcAssetFigure(a)).join('')+options(q.alts.map(a=>{const ls=a.lines.filter(l=>!slot.test(l)).map(l=>l.trim()).filter(Boolean);return [a.label,'',ls.map((l,i)=>inline(l,l===a.lines[0]?.trim()&&!i?a.label+') '+l:l)).join(' ')];}))+flow(late.join('\n'),xs);})()+(q.open&&!teacher?answers(p):'')+'</section>').join('');
 };
 function kinds(e,p){return p.sourceMode==='bank'?e.items.map(q=>({open:q.type!=='Objetiva',letters:q.type==='Objetiva'?q.alternatives.filter(v=>v.trim()).length:0})):dcProLines(p.body).items.map(q=>({open:q.open,letters:q.alts.length}));}
 const footerText=(e,p)=>[e.course,s(p.module)||s(e.period),s(p.shift)||(isAI(p)?'':dcHeaderGroup(e,p))].map(s).filter((v,i,a)=>v&&a.indexOf(v)===i).join(' – ').toUpperCase();
 function header(e,p){
  const img='<img src="'+dcPucLogo+'" alt="Marca PUC Goiás" draggable="false">';
  if(isAI(p))return '<header class="exam-head">'+img+'<div><div class="institution">PONTIFÍCIA UNIVERSIDADE CATÓLICA DE GOIÁS</div><div>PRÓ-REITORIA DE GRADUAÇÃO</div><div>Coordenação de Apoio Pedagógico</div><div>Avaliação Interdisciplinar '+esc(p.academicTerm||'')+'</div></div></header>';
  const code=s(p.disciplineCode);
  return '<header class="exam-head">'+img+'<div><div class="institution">PONTIFÍCIA UNIVERSIDADE CATÓLICA DE GOIÁS</div><div>Escola de Ciências Sociais e da Saúde</div><div>Curso: '+esc(e.course||'')+'</div><div>Disciplina: '+esc([code,e.discipline].filter(Boolean).join(' · '))+'&nbsp;&nbsp;&nbsp;Turma: '+esc(dcHeaderGroup(e,p))+'</div><div>Professor: '+esc(e.teacher||'')+'</div></div></header>';
 }
 dcProHeader=header;
 function coverPage(e,p){
  const ks=kinds(e,p),open=ks.filter(k=>k.open).length,n=ks.length,g=Math.min(n,Number(p.general)||0),per=p.perception==='sim'?5:0,total=n+per;
  const max=Math.max(4,...ks.map(k=>k.letters)),letters=[...'ABCDE'].slice(0,max).map(x=>x+')');
  const m=Number(e.duration),h=Number.isFinite(m)&&m>0?m:180,time=h%60===0?(h/60)+' ('+words(h/60)+') hora'+(h===60?'':'s'):h+' minutos';
  const parts=[g?'as '+count(g)+' primeiras de FORMAÇÃO GERAL':'',n-g?count(n-g)+' de CONHECIMENTOS ESPECÍFICOS de seu curso':''].filter(Boolean).join(' e ');
  const list=[
   'Você está recebendo este CADERNO DE PROVA que contém '+count(total)+' questões'+(open?', das quais '+count(open)+' '+(open===1?'é discursiva':'são discursivas')+' e as demais de múltipla escolha':' de múltipla escolha')+', sendo '+parts+'.'+(per?' As 05 (cinco) questões finais referem-se à sua percepção sobre a prova.':'')+' Você deverá responder as '+total+' questões.',
   (open?'Nas questões de múltipla escolha, apenas':'Apenas')+' uma alternativa é correta e deve ser assinalada em '+letters.slice(0,-1).join(', ')+' ou '+letters.at(-1)+'.',
   ...(open?['Responda cada questão discursiva em, no máximo, '+(Number(p.lines)||15)+' linhas. O texto que ultrapassar o espaço destinado à resposta será desconsiderado.']:[]),
   'Confira no rodapé de sua prova se ela corresponde ao curso, turno e período que você está cursando. Estes dados corresponderão à correção adequada de sua prova.',
   'Confira seu nome e número de matrícula no CARTÃO-RESPOSTA. Após a conferência, quando autorizado, assine-o no espaço destinado à “assinatura do candidato”.',
   'Observar atentamente as instruções contidas nas questões: as imagens, tabelas, gráficos ou textos relacionados.',
   'A prova terá duração máxima de '+time+' e duração mínima de 1 (uma) hora. O professor aplicador irá informá-lo sobre o tempo.',
   'Quando terminar, entregue '+(open?'o CARTÃO-RESPOSTA e este caderno':'somente o CARTÃO-RESPOSTA')+' ao responsável pela sala e assine a lista de chamada. Não saia sem assinar.',
   ...s(e.instructions).split(/\n+/).map(s).filter(Boolean)
  ];
  return '<section class="exam-cover">'+header(e,p)+'<p>Prezado Estudante PUC Goiás</p><p>LEIA COM ATENÇÃO AS INSTRUÇÕES ABAIXO:</p>'+list.map((t,i)=>'<p>'+(i+1)+'. '+esc(t)+'</p>').join('')+'<p>BOA PROVA!</p></section>';
 }
 function perception(start){return '<div class="exam-perception"><p class="center exam-command"><strong>PERCEPÇÃO DO ALUNO SOBRE A PROVA</strong></p></div>'+PERCEPTION.map(([t,xs],i)=>'<section class="exam-item">'+title(start+i,false,'','')+copy(t)+options(xs.map((v,j)=>['ABCD'[j],v]))+'</section>').join('');}
 function grouped(html,p,teacher){
  if(teacher||p.columns!=='2')return html;
  const box=document.createElement('template');box.innerHTML=html;const out=[];let cols=null;
  for(const el of [...box.content.children]){
   if(el.classList.contains('exam-item')&&!el.classList.contains('exam-open')){if(!cols){cols=document.createElement('div');cols.className='exam-cols';out.push(cols);}cols.append(el);}
   else{cols=null;out.push(el);}
  }
  return out.map(x=>x.outerHTML).join('');
 }
 dcPaperArticle=function(e,p,teacher){
  const issues=dcPaperIssues(e,p,teacher),blocked=!teacher&&p.sourceMode==='text'&&dcAnswerSection(p.body);
  const items=kinds(e,p),t=dcBankTotal(e);
  let body=blocked?'<p>Retire o gabarito do texto antes de gerar a versão do estudante.</p>':p.sourceMode==='bank'?e.items.map((q,i)=>dcProBankItem(e,q,i,teacher)).join(''):dcProText(e,p,teacher);
  if(isAI(p)&&p.perception==='sim'&&!blocked&&!teacher)body+=perception(items.length+1);
  body=grouped(body,p,teacher);
  const draft=issues.length?'<aside class="paper-draft"><strong>RASCUNHO · NÃO APLICAR</strong><br>'+esc(issues.join('; '))+'.</aside>':'';
  const key=teacher&&p.sourceMode==='text'&&p.key.trim()?'<section class="paper-key exam-item"><h2>Gabarito e critérios</h2><div class="paper-copy pre">'+esc(p.key)+'</div></section>':'';
  const note=!blocked&&window.DC15Policy?.declaration(e,p)||'',told=note?'<p class="exam-ai-note">'+esc(note)+'</p>':'',log=teacher?window.DC15Policy?.registry(e,p)||'':'';
  const foot='<div class="exam-foot">'+esc(footerText(e,p))+'</div>';
  if(isAI(p))return '<article class="dc-paper">'+(teacher?'':coverPage(e,p))+header(e,p)+(teacher?'<div class="exam-title"><h1>'+esc(e.title==='Novo pedido'?'Avaliação Interdisciplinar':e.title||'Avaliação Interdisciplinar')+'</h1><div class="exam-version">Versão do professor</div></div>':'')+draft+body+key+log+told+foot+'</article>';
  const open=items.some(k=>k.open),value=p.sourceMode==='bank'?t.total:e.target;
  const meta=[['Semestre letivo',p.academicTerm],['Data',/^\d{4}-\d\d-\d\d$/.test(p.date)?p.date.split('-').reverse().join('/'):p.date],['Duração',e.duration?e.duration+' min':''],['Valor',points(value)]].filter(x=>s(x[1]));
  const notes=[s(e.instructions),open&&!teacher?'Responda cada questão discursiva em, no máximo, '+(Number(p.lines)||15)+' linhas.':''].filter(Boolean).join('\n');
  return '<article class="dc-paper">'+header(e,p)+'<div class="exam-title"><h1>'+esc(e.title==='Novo pedido'?'Avaliação':e.title||'Avaliação')+'</h1>'+(teacher?'<div class="exam-version">Versão do professor</div>':'')+'</div><div class="paper-meta">'+meta.map(([k,v])=>'<div><strong>'+k+':</strong> '+esc(v)+'</div>').join('')+'</div>'+(teacher?'':'<p class="paper-student"><strong>Nome:</strong> ____________________________________________________  <strong>Matrícula:</strong> ________________</p>')+draft+(notes?'<div class="exam-instructions"><strong>Instruções:</strong>'+copy(notes)+'</div>':'')+body+key+log+told+foot+'</article>';
 };
 const css=`
 .dc-paper{--ink:#000;font:11pt/1.2 "Times New Roman",Times,serif;color:#000;padding:15mm 15mm 25mm;position:relative}
 .dc-paper p{margin:0 0 5pt;text-align:justify}.dc-paper .center{text-align:center}.dc-paper .hang{padding-left:14pt;text-indent:-14pt}.dc-paper .source{text-align:right;font-size:9pt}.dc-paper .pre{white-space:pre-wrap}.dc-paper .at-right{text-align:right}.dc-paper .at-left{text-align:left}.dc-paper .verse{margin-bottom:0}.dc-paper .exam-math{font-size:1.05em}.dc-paper .small{font-size:10pt;line-height:1.2}.dc-paper .exam-box{border:1px solid #555;padding:2mm 2.5mm;margin:0 0 5pt}.dc-paper .exam-box p:last-child{margin-bottom:0}.dc-paper em{font-style:italic}.dc-paper sup,.dc-paper sub{font-size:.72em;line-height:0}.dc-paper .exam-table-source td,.dc-paper .exam-table-source th{border:1px solid #555;padding:1mm 1.3mm;text-align:left;background:none;color:#000;vertical-align:top}.dc-paper .exam-table-source th{font-weight:700}
 .dc-paper header.exam-head{display:grid;grid-template-columns:28.8mm minmax(0,1fr);gap:5mm;border:0;padding:0;margin:0 0 6mm;align-items:start}.dc-paper header.exam-head img{width:28.8mm;max-width:100%;margin:0}
 .dc-paper .exam-head .institution{font:inherit;letter-spacing:0;color:#000;margin:0;text-transform:none}
 .dc-paper .exam-title{display:block;margin:0 0 2mm;text-align:center}.dc-paper .exam-title h1,.dc-paper .exam-version{text-align:center}.dc-paper .exam-title h1{font:700 13pt/1.2 "Times New Roman",Times,serif;letter-spacing:0;color:#000}
 .dc-paper .exam-version,.dc-paper .paper-meta,.dc-paper .paper-student{font:11pt/1.3 "Times New Roman",Times,serif;letter-spacing:0;color:#000}.dc-paper .exam-version{font-weight:700}
 .dc-paper .paper-student{border:0;padding:1mm 0;margin:0 0 4mm}.dc-paper .exam-instructions{background:none;border:1px solid #000;padding:2mm 3mm;margin:0 0 5mm}
 .dc-paper .exam-cols{column-count:2;column-gap:12.5mm;margin:0 0 4mm}.dc-paper .exam-item{border:0;padding:0;margin:0 0 6mm}
 .dc-paper .exam-item h2{font:700 11pt/1.2 "Times New Roman",Times,serif;color:#000;letter-spacing:0;text-transform:uppercase;justify-content:flex-start;gap:6px;margin:0 0 4pt;break-after:avoid}
 .dc-paper .exam-points{font:400 11pt "Times New Roman",Times,serif;color:#000}
 .dc-paper .exam-alts{margin:5pt 0 0}.dc-paper .exam-alts li{grid-template-columns:5mm 1fr;gap:0;margin:0 0 1pt;text-align:justify}.dc-paper .exam-alt-label{font:inherit;padding:0}
 .dc-paper .exam-figure figcaption,.dc-paper .exam-table-figure figcaption{font:700 9pt/1.25 Arial,sans-serif;color:#000;text-align:center}.dc-paper .exam-table{font:10pt/1.25 "Times New Roman",Times,serif}
 .dc-paper .paper-answer-space{height:auto;background:none;border:0;margin:4mm 0 0}.dc-paper .answer-lines{width:100%;border-collapse:collapse}.dc-paper .answer-lines td{border:1px solid #777;height:7.5mm;padding:0 1mm;font-size:9pt}.dc-paper .answer-lines td:first-child{width:8mm;text-align:center}
 .dc-paper .exam-cover{min-height:225mm;margin-bottom:10mm;border-bottom:1px dashed #999}.dc-paper .exam-cover p{margin-bottom:9pt}.dc-paper .exam-perception{margin:6mm 0 3mm}
 .dc-paper .exam-ai-note{font-size:9pt;margin-top:4mm;border-top:1px solid #777;padding-top:2mm}
 .dc-paper .exam-foot{font:10pt Arial,sans-serif;margin-top:8mm}
 @media(max-width:700px){.dc-paper .exam-cols{column-count:1}}
 @media print{@page{size:A4;margin:15mm 15mm 25mm}.dc-paper{padding:0 .5mm 0 0}.dc-paper .exam-cols{column-count:2}.dc-paper .exam-cover{border:0;break-after:page;min-height:0}.dc-paper .exam-foot{display:none}.dc-paper .exam-alts li,.dc-paper .answer-lines tr{break-inside:avoid}.dc-paper .paper-copy{orphans:2;widows:2}}
 `;
 dcPaperStyle+=css;const el=document.createElement('style');el.textContent=css;document.head.append(el);
 const beforePrint=dcPrintPaper;
 dcPrintPaper=function(){
  let st=$('dc15PageFooter');if(!st){st=document.createElement('style');st.id='dc15PageFooter';document.head.append(st);}
  st.textContent='@media print{@page{@bottom-left{content:'+JSON.stringify(footerText(exam(),dcProof())).replace(/</g,'')+';font:10pt Arial,sans-serif}@bottom-right{content:counter(page);font:10pt Arial,sans-serif;color:#000}}}';
  return beforePrint.apply(this,arguments);
 };

 /* Word: seções de uma e duas colunas, como no template. */
 const W=10204;
 const run=(t,o={})=>'<w:r><w:rPr><w:rFonts w:ascii="'+(o.font||'Times New Roman')+'" w:hAnsi="'+(o.font||'Times New Roman')+'" w:cs="'+(o.font||'Times New Roman')+'"/>'+(o.bold||o.fl&1?'<w:b/>':'')+(o.fl&2?'<w:i/>':'')+(o.fl&32?'<w:strike/>':'')+'<w:color w:val="000000"/><w:sz w:val="'+(o.size||22)+'"/>'+(o.fl&4?'<w:u w:val="single"/>':'')+(o.fl&24?'<w:vertAlign w:val="'+(o.fl&8?'superscript':'subscript')+'"/>':'')+'</w:rPr>'+String(t).split('\n').map((l,i)=>(i?'<w:br/>':'')+'<w:t xml:space="preserve">'+dcXml(l)+'</w:t>').join('')+'</w:r>';
 const para=(inner,o={})=>'<w:p><w:pPr>'+(o.keep?'<w:keepNext/>':'')+(o.lines?'<w:keepLines/>':'')+'<w:widowControl/>'+(o.box?'<w:pBdr>'+['top','left','bottom','right'].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:space="4" w:color="555555"/>').join('')+'</w:pBdr>':'')+'<w:spacing w:before="'+(o.before||0)+'" w:after="'+(o.after??100)+'" w:line="240" w:lineRule="auto"/>'+(o.hang?'<w:ind w:left="'+o.hang+'" w:hanging="'+o.hang+'"/>':o.ind?'<w:ind w:left="'+o.ind[0]+'" w:right="'+o.ind[2]+'" '+(o.ind[1]<0?'w:hanging="'+-o.ind[1]:'w:firstLine="'+o.ind[1])+'"/>':'')+'<w:jc w:val="'+(o.align||'both')+'"/></w:pPr>'+inner+'</w:p>';
 dcWP=function(t,o={}){
  const k=o.kind||'body',bold=o.bold||['head','title','item','warn','cap'].includes(k);
  return para(run(t??'',{bold,size:k==='title'?26:k==='cap'?18:k==='foot'?20:22,font:k==='cap'||k==='foot'?'Arial':''}),{keep:o.keep||['title','item','cap'].includes(k),align:o.align||(k==='cap'?'center':['label','title','item','warn','foot'].includes(k)?'left':'both'),before:k==='item'?120:0,after:k==='label'?20:k==='alt'?20:100,hang:k==='alt'?340:0});
 };
 const sect=(cols,first,type)=>'<w:sectPr>'+'<w:footerReference w:type="default" r:id="rIdFooter"/>'+(type?'<w:type w:val="'+type+'"/>':'')+'<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="851" w:right="851" w:bottom="1418" w:left="851" w:header="709" w:footer="709" w:gutter="0"/><w:cols'+(cols===2?' w:num="2"':'')+' w:space="708"/></w:sectPr>';
 function lineTable(n){return '<w:tbl><w:tblPr><w:tblW w:w="'+W+'" w:type="dxa"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:space="0" w:color="777777"/>').join('')+'</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="500"/><w:gridCol w:w="'+(W-500)+'"/></w:tblGrid>'+Array.from({length:n},(_,i)=>'<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="397" w:hRule="exact"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="500" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>'+para(run(i+1,{size:18}),{align:'center',after:0})+'</w:tc><w:tc><w:tcPr><w:tcW w:w="'+(W-500)+'" w:type="dxa"/></w:tcPr>'+para('',{after:0})+'</w:tc></w:tr>').join('')+'</w:tbl>';}
 dcWordDocument=async function(e,p,teacher){
  if(!teacher&&p.sourceMode==='text'&&dcAnswerSection(p.body))throw Error('Retire o gabarito da versão do estudante.');
  if(p.sourceMode==='text'?!p.body.trim():!e.items.length)throw Error('Adicione o conteúdo antes de exportar.');
  const art=new DOMParser().parseFromString(dcPaperArticle(e,p,teacher),'text/html').querySelector('article');
  const media=[],rel=[],cache=new Map();let shape=0;
  async function img(node,w,h,align){
   const src=node.getAttribute('src');let a=cache.get(src);
   if(!a){a=await dcImageBytes(src);a.id=media.length+1;const name='image'+a.id+'.'+a.mime;media.push(['word/media/'+name,a.bytes]);rel.push('<Relationship Id="rIdImg'+a.id+'" Type="'+dcRelNS+'/image" Target="media/'+name+'"/>');cache.set(src,a);}
   shape++;return dcWDrawing(a.id,node.alt||'',a.ratio,w,h,align).replace(/(<w:jc [^>]*\/>)(<w:spacing [^>]*\/>)/,'$2$1').replace(/<wp:docPr id="\d+"/,'<wp:docPr id="'+shape+'"');
  }
  const BIT={STRONG:1,B:1,EM:2,I:2,U:4,SUP:8,SUB:16,S:32};
  const runs=(el,o={},fl=0)=>[...el.childNodes].map(n=>n.nodeType===3?(n.textContent?run(n.textContent,{...o,fl}):''):n.nodeType===1&&n.tagName.toLowerCase()==='math'?(()=>{try{return DC15Math.word(JSON.parse(n.getAttribute('data-m')),n.hasAttribute('displaystyle')&&n.parentElement.tagName==='P');}catch{return run(n.getAttribute('data-t')||'',o);}})():n.nodeType===1?runs(n,o,fl|(BIT[n.tagName]||0)):'').join('');
  /* Tabela importada: mesmas mesclas do arquivo. */
  function sourceTable(t,w){
   const n=Number(t.dataset.cols)||1,cw=Math.floor(w/n),grid=[...t.rows].map(()=>Array(n).fill(null));
   [...t.rows].forEach((tr,r)=>{let c=0;for(const x of tr.cells){while(grid[r][c])c++;for(let i=0;i<x.rowSpan;i++)if(grid[r+i])for(let j=0;j<x.colSpan;j++)grid[r+i][c+j]={x,first:!i,lead:!j};c+=x.colSpan;}});
   return '<w:tbl><w:tblPr><w:tblW w:w="'+cw*n+'" w:type="dxa"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:space="0" w:color="555555"/>').join('')+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+Array(n).fill('<w:gridCol w:w="'+cw+'"/>').join('')+'</w:tblGrid>'+grid.map(row=>'<w:tr><w:trPr><w:cantSplit/></w:trPr>'+row.map(g=>!g?'<w:tc><w:tcPr><w:tcW w:w="'+cw+'" w:type="dxa"/></w:tcPr>'+para('',{after:0})+'</w:tc>':!g.lead?'':'<w:tc><w:tcPr><w:tcW w:w="'+cw*g.x.colSpan+'" w:type="dxa"/>'+(g.x.colSpan>1?'<w:gridSpan w:val="'+g.x.colSpan+'"/>':'')+(g.x.rowSpan>1?'<w:vMerge'+(g.first?' w:val="restart"':'')+'/>':'')+'</w:tcPr>'+para(g.first?runs(g.x,{size:20,bold:g.x.tagName==='TH'}):'',{align:'left',after:20,before:20})+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>'+para('',{after:40});
  }
  const copyPara=el=>para(runs(el,{bold:!!el.closest('.exam-command')&&!!el.querySelector('strong'),size:el.classList.contains('source')||el.classList.contains('exam-ai-note')?18:el.classList.contains('small')?20:22}),{box:!!el.closest('.exam-box'),after:el.classList.contains('verse')?0:100,ind:el.dataset.ind?.split(',').map(Number),align:el.classList.contains('center')?'center':el.classList.contains('source')||el.classList.contains('at-right')?'right':el.classList.contains('at-left')||el.textContent.includes('\n')?'left':'both',hang:el.classList.contains('hang')?340:0,keep:!!el.closest('.exam-command')});
  async function walk(el,wide=true){
   const c=el.classList,tag=el.tagName;
   if(tag==='HEADER'){const text=[...el.querySelector('div').children].map(x=>dcWP(x.textContent.replace(/\u00a0/g,' '),{kind:'label'})).join('');return dcWTable([[await img(el.querySelector('img'),105.6,150,'left'),text]],[2080,W-2080],'header').replace(/<w:tblBorders>[\s\S]*?<\/w:tblBorders>/,'')+para('',{after:60});}
   if(c.contains('exam-foot'))return '';
   if(c.contains('exam-title'))return dcWP(el.querySelector('h1').textContent,{kind:'title',align:'center'})+(el.querySelector('.exam-version')?dcWP('VERSÃO DO PROFESSOR',{kind:'label',bold:true,align:'center'}):'');
   if(c.contains('paper-meta'))return dcWP([...el.children].map(x=>x.textContent).join('     '),{kind:'label'});
   if(c.contains('paper-student'))return para(run(el.textContent),{align:'left',before:80,after:160});
   if(c.contains('paper-draft'))return dcWP('RASCUNHO · NÃO APLICAR\n'+(el.lastChild?.textContent||''),{kind:'warn'});
   if(tag==='H2')return dcWP([...el.children].length?[...el.children].map(x=>x.textContent).join(' ').toUpperCase().replace(/\(([\d,.]+ PONTOS?)\)/,m=>m.toLowerCase()):el.textContent,{kind:'item'});
   if(tag==='H3'||c.contains('exam-analysis-item-title'))return dcWP(el.textContent,{kind:'item'});
   if(c.contains('exam-figure')){const cap=el.querySelector('figcaption');const pic=el.querySelector('img'),max=wide?590:300;return await img(pic,pic.dataset.mm?Math.min(max,pic.dataset.mm*3.78):max,pic.dataset.mm?700:345,c.contains('at-right')?'right':c.contains('at-left')?'left':'center')+(cap?dcWP([...cap.childNodes].map(n=>n.textContent).join('\n'),{kind:'cap'}):'');}
   if(c.contains('exam-table-figure')&&el.querySelector('.exam-table-source'))return sourceTable(el.querySelector('table'),wide?W:4748);
   if(c.contains('exam-table-figure')){const rows=[...el.querySelector('table').rows].map(r=>[...r.cells].map(x=>x.textContent)),cap=el.querySelector('figcaption'),w=wide?W:4748;return (cap?dcWP([...cap.childNodes].map(n=>n.textContent).join('\n'),{kind:'cap'}):'')+dcWTable(rows,Array(rows[0].length).fill(Math.floor(w/rows[0].length)))+para('',{after:40});}
   if(c.contains('exam-alts'))return [...el.children].map(li=>para(run(li.children[0].textContent+' ')+runs(li.children[1]),{hang:340,after:20,lines:true})).join('')+para('',{after:60});
   if(c.contains('paper-answer-space'))return lineTable(el.querySelectorAll('tr').length)+para('',{after:60});
   if(c.contains('pre'))return dcWP(el.textContent,{align:'left'});
   if(tag==='P')return el.textContent.trim()?copyPara(el):'';
   if(el.children.length){let out='';for(const n of el.childNodes){if(n.nodeType===3){if(n.textContent.trim())out+=dcWP(n.textContent.trim());}else out+=n.tagName==='STRONG'?dcWP(n.textContent,{bold:true,kind:'label'}):await walk(n,wide);}return out;}
   return el.textContent.trim()?dcWP(el.textContent):'';
  }
  const parts=[];const add=(cols,xml,type)=>{const last=parts.at(-1);if(last&&last.cols===cols&&!type)last.xml+=xml;else parts.push({cols,xml,type:type||(parts.length?'continuous':'')});};
  let page=false;
  for(const el of art.children){
   if(el.classList.contains('exam-cover')){let x='';for(const n of el.children)x+=await walk(n);add(1,x);page=true;continue;}
   let xml='';if(el.classList.contains('exam-cols'))for(const n of el.children)xml+=await walk(n,false);else xml=await walk(el);
   if(!xml)continue;add(el.classList.contains('exam-cols')?2:1,xml,page?'nextPage':'');page=false;
  }
  const body=parts.map((x,i)=>x.xml+(i<parts.length-1?'<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>'+sect(x.cols,!i,x.type)+'</w:pPr></w:p>':sect(x.cols,!i,x.type))).join('');
  const ns='xmlns:w="'+dcWordNS+'" xmlns:r="'+dcRelNS+'" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const types=dcXmlHead+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>';
  rel.push('<Relationship Id="rIdFooter" Type="'+dcRelNS+'/footer" Target="footer1.xml"/>');
  const fr=t=>'<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/></w:rPr>'+t+'</w:r>';
  const footer=dcXmlHead+'<w:ftr xmlns:w="'+dcWordNS+'"><w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="'+W+'"/></w:tabs></w:pPr>'+fr('<w:t xml:space="preserve">'+dcXml(footerText(e,p))+'</w:t>')+fr('<w:tab/>')+'<w:fldSimple w:instr="PAGE">'+fr('<w:t>1</w:t>')+'</w:fldSimple></w:p></w:ftr>';
  return dcZipStore([['[Content_Types].xml',types],['_rels/.rels',dcXmlHead+'<Relationships xmlns="'+dcPackRel+'"><Relationship Id="rIdDoc" Type="'+dcRelNS+'/officeDocument" Target="word/document.xml"/></Relationships>'],['word/document.xml',dcXmlHead+'<w:document '+ns+'><w:body>'+body+'</w:body></w:document>'],['word/_rels/document.xml.rels',dcXmlHead+'<Relationships xmlns="'+dcPackRel+'">'+rel.join('')+'</Relationships>'],['word/footer1.xml',footer],...media]);
 };
 window.DC15Paper=Object.freeze({isAI,points,footerText,PERCEPTION});
 if(window.DC_TEST)Object.assign(window.DC_TEST,{dcProLines,dcPaperArticle,dcWordDocument});
})();

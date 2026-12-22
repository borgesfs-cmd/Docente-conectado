/* Materiais da avaliação: vários arquivos de conteúdo lidos no próprio navegador. */
(() => {
 'use strict';
 const PER_FILE=60000, TOTAL=180000, MAX_FILES=8;
 const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const stop=new Set('para como entre sobre pela pelo pelas pelos dos das com uma que seus suas mais cada este esta esse essa sendo quando onde texto conteudo conteudos tema temas aula aulas unidade'.split(' '));
 const terms=s=>[...new Set(norm(s).split(/[^a-z0-9]+/).filter(w=>w.length>3&&!stop.has(w)).map(w=>w.slice(0,7)))];
 function list(e=exam()){
  if(!Array.isArray(e.materials))e.materials=[];
  e.materials=e.materials.filter(m=>m&&typeof m.name==='string'&&typeof m.text==='string').slice(0,MAX_FILES);
  return e.materials;
 }
 const active=e=>list(e).filter(m=>m.use!==false&&m.text.trim());
 function pieces(text){
  const out=[];let now='';
  for(const line of String(text).split(/\n+/)){
   if(now&&now.length+line.length>650){out.push(now);now='';}
   if(line.length>900){for(const s of line.match(/[\s\S]{1,650}(?:\s|$)/g)||[line])out.push(s.trim());continue;}
   now+=(now?'\n':'')+line;
  }
  if(now)out.push(now);return out;
 }
 /* Mantém os trechos mais próximos dos conteúdos informados, na ordem original. */
 function relevant(text,topic,limit){
  if(text.length<=limit)return text;
  const wanted=terms(topic),all=pieces(text).map((t,i)=>{const n=norm(t);return {t,i,score:wanted.reduce((s,w)=>s+(n.includes(w)?1:0),0)};});
  const order=wanted.length?[...all].sort((a,b)=>b.score-a.score||a.i-b.i):all;
  const pick=[];let used=0;
  for(const p of order){if(used+p.t.length+8>limit)continue;pick.push(p);used+=p.t.length+8;if(limit-used<120)break;}
  let prev=-1;return pick.sort((a,b)=>a.i-b.i).map(p=>{const gap=prev>=0&&p.i!==prev+1?'[…]\n':'';prev=p.i;return gap+p.t;}).join('\n');
 }
 function excerpt(e=exam(),limit=12000){
  const xs=active(e);if(!xs.length)return '';
  const topic=[e.content,e.competencies].join(' '),share=Math.max(400,Math.floor(limit/xs.length)-90);
  return xs.map(m=>'['+m.name+']\n'+relevant(m.text,topic,share)).join('\n\n').slice(0,limit);
 }
 async function read(file){
  if(/\.docx$/i.test(file.name))return DC15Word.readDocx(file);
  if(/\.pptx$/i.test(file.name))return DC15Word.readPptx(file);
  if(/\.pdf$/i.test(file.name))return (await dcExtractPDF(file,900000)).pages.map(p=>p.page).join('\n\n');
  if(/\.txt$/i.test(file.name)){if(file.size>2e6)throw Error('O TXT precisa ter até 2 MB.');return (await file.text()).replace(/^\uFEFF/,'');}
  if(/\.(?:doc|ppt)$/i.test(file.name))throw Error('Formato antigo do Office. Abra o arquivo e use “Salvar como” .docx ou .pptx.');
  throw Error('Use PDF com texto, Word (.docx), PowerPoint (.pptx) ou TXT.');
 }
 function rows(e){
  const xs=list(e);if(!xs.length)return '<p class="muted">Nenhum arquivo adicionado.</p>';
  return '<ul class="dc15-material-list">'+xs.map(m=>'<li><label class="check"><input type="checkbox" data-dc15-material-use="'+esc(m.id)+'" '+(m.use!==false?'checked':'')+'> <span><strong>'+esc(m.name)+'</strong><small>'+new Intl.NumberFormat('pt-BR').format(m.text.length)+' caracteres'+(m.reduced?' · arquivo longo: foram mantidos os trechos mais próximos dos conteúdos':'')+'</small></span></label><button type="button" data-dc15-material-remove="'+esc(m.id)+'" aria-label="Remover '+esc(m.name)+'">Remover</button></li>').join('')+'</ul>';
 }
 const card=e=>'<section class="card" id="dc15Materials" aria-labelledby="dc15MaterialsTitle"><h3 id="dc15MaterialsTitle">Enviar materiais da disciplina (opcional)</h3><p>Adicione os textos, capítulos ou slides trabalhados com a turma. As questões serão pedidas com base neles. Aceita PDF com texto, Word (.docx), PowerPoint (.pptx) e TXT, até '+MAX_FILES+' arquivos.</p><div class="field"><label for="dc15MaterialFile">Selecionar arquivos</label><input id="dc15MaterialFile" type="file" multiple accept=".pdf,.docx,.pptx,.txt"></div><p id="dc15MaterialStatus" role="status" aria-live="polite"></p><div id="dc15MaterialList">'+rows(e)+'</div><p class="muted">A leitura é feita neste navegador. Os trechos só saem daqui quando você copia o pedido ou usa a geração por IA. Não envie dados de estudantes ou de pacientes.</p></section>';
 const style=document.createElement('style');style.textContent='.dc15-material-list{list-style:none;padding:0;margin:8px 0}.dc15-material-list li{display:flex;gap:10px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding:8px 0;flex-wrap:wrap}.dc15-material-list small{display:block;color:var(--muted)}.dc15-material-list strong{overflow-wrap:anywhere}.dc15-ref-more>summary{cursor:pointer;font-weight:700;padding:8px 0}';document.head.append(style);
 const before=qpPrepareView;
 qpPrepareView=function(e){
  let html=before(e);if(qpModeNeedsSource(qpConfig(e)))return html;
  const mark='<section class="card"><h3>3. Escolha formatos e quantidades</h3>';
  html=html.includes(mark)?html.replace(mark,()=>card(e)+mark):html+card(e);
  return html.replace(/<section class="card"><h3>PDF ou Word de referência \(opcional\)<\/h3>[\s\S]*?<\/section>/,m=>'<details class="dc15-ref-more" '+(dcPDFReference(e).text?'open':'')+'><summary>Colar ou recortar um trecho específico (opcional)</summary>'+m+'</details>');
 };
 const sign=qpSignature;
 qpSignature=function(e=exam()){return JSON.stringify([sign(e),active(e).map(m=>[m.id,m.text.length])]);};
 const valid=qpValidate;
 qpValidate=function(e=exam()){
  const issue=valid(e);if(issue?.id!=='e_content'||!active(e).length)return issue;
  const copy={...e,content:'Conteúdos dos materiais enviados'};return valid(copy);
 };
 function refresh(){const host=$('dc15MaterialList');if(host)host.innerHTML=rows(exam());}
 document.addEventListener('change',async ev=>{
  const el=ev.target;
  if(el.dataset?.dc15MaterialUse){const m=list().find(x=>x.id===el.dataset.dc15MaterialUse);if(m){m.use=el.checked;persist();}return;}
  if(el.id!=='dc15MaterialFile')return;
  const files=[...el.files],e=exam(),status=$('dc15MaterialStatus');el.value='';const notes=[];
  for(const f of files){
   if(status.isConnected)status.textContent='Lendo '+f.name+'…';
   try{
    const xs=list(e);if(xs.length>=MAX_FILES)throw Error('O limite é de '+MAX_FILES+' arquivos por avaliação.');
    if(xs.some(m=>m.name===f.name.slice(0,180)))throw Error('Este arquivo já foi adicionado.');
    const raw=(await read(f)).replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();
    if(!raw)throw Error('O arquivo não tem texto.');
    const room=Math.min(PER_FILE,TOTAL-xs.reduce((n,m)=>n+m.text.length,0));
    if(room<2000)throw Error('O espaço de materiais desta avaliação acabou. Remova um arquivo.');
    const text=relevant(raw,[e.content,e.competencies].join(' '),room),item={id:uid(),name:f.name.slice(0,180),text,use:true,reduced:text.length<raw.length};
    e.materials=[...xs,item];persist();
    if(saveFailure){e.materials=xs;persist();throw Error('Não há espaço neste navegador para guardar o arquivo.');}
    notes.push(f.name+': adicionado.');
   }catch(err){notes.push(f.name+': '+String(err?.name==='PasswordException'?'PDF protegido por senha.':err?.message||'não foi possível ler.'));}
  }
  if(exam()?.id!==e.id)return;refresh();const st=$('dc15MaterialStatus');if(st)st.textContent=notes.join(' ');
 });
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-dc15-material-remove]');if(!b)return;
  exam().materials=list().filter(m=>m.id!==b.dataset.dc15MaterialRemove);persist();refresh();$('dc15MaterialStatus').textContent='Material removido.';
 });
 window.DC15Materials=Object.freeze({list,active,excerpt,relevant});
 render();
})();

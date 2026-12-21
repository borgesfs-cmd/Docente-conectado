/* Docente Conectado v15 – local, read-only text imports. */
(() => {
 const LIMIT=2*1024*1024, ZIP_MAX=8*1024*1024, W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const WS='http://purl.oclc.org/ooxml/wordprocessingml/main';
 const bad=()=>new Error('DOCX inválido ou não compatível. Salve uma nova cópia em .docx no Word ou LibreOffice.');
 const decoder=new TextDecoder('utf-8',{fatal:true});
 const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^(i&1?0xedb88320:0);return i;});
 function crc(data){let c=0xffffffff;for(const b of data)c=(c>>>8)^crcTable[(c^b)&255];return (c^0xffffffff)>>>0;}
 function locate(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),u=(i)=>v.getUint32(i,true),h=(i)=>v.getUint16(i,true);
  const name=(start,n)=>{try{return decoder.decode(b.subarray(start,start+n));}catch{throw bad();}};
  let end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--){if(u(i)===0x06054b50&&i+22+h(i+20)===b.length){end=i;break;}}
  if(end<0||h(end+4)!==0||h(end+6)!==0||h(end+8)!==h(end+10)||h(end+10)>1024)throw bad();
  const count=h(end+10), cSize=u(end+12), cOff=u(end+16);
  if(!count||cOff+cSize!==end)throw bad();
  let found=null,cursor=cOff,types=false, seen=new Set();
  for(let i=0;i<count;i++){
   if(cursor+46>end||u(cursor)!==0x02014b50)throw bad();
   const n=h(cursor+28),x=h(cursor+30),c=h(cursor+32),next=cursor+46+n+x+c;
   if(!n||next>end||h(cursor+34)!==0)throw bad();
   const key=name(cursor+46,n);
   if(seen.has(key))throw bad();seen.add(key);
   if(/(?:^|\/)(?:vbaProject\.bin|vbaData\.xml)$/i.test(key))throw new Error('Arquivos Word com macros não são aceitos.');
   if(key==='[Content_Types].xml')types=true;
   if(key==='word/document.xml') found={flag:h(cursor+8),method:h(cursor+10),crc:u(cursor+16),compressed:u(cursor+20),size:u(cursor+24),off:u(cursor+42)};
   cursor=next;
  }
  if(cursor!==end||!types||!found)throw bad();
  const {flag,method,compressed,size,off}=found;
  if(flag&0x2041||![0,8].includes(method)||!size||size>LIMIT||!compressed||compressed>ZIP_MAX||off+30>cOff)throw bad();
  if(u(off)!==0x04034b50||h(off+6)!==flag||h(off+8)!==method)throw bad();
  const ln=h(off+26), lx=h(off+28), from=off+30+ln+lx;
  if(from+compressed>cOff||name(off+30,ln)!=='word/document.xml')throw bad();
  if(!(flag&8)&&(u(off+14)!==found.crc||u(off+18)!==compressed||u(off+22)!==size))throw bad();
  return {...found,bytes:b.subarray(from,from+compressed)};
 }
 async function decompress(meta){
  if(meta.method===0){if(meta.bytes.length!==meta.size)throw bad();return meta.bytes;}
  let pipe;try{pipe=new DecompressionStream('deflate-raw');}catch{throw new Error('Este navegador não possui leitor DOCX local. Tente uma versão atualizada do Chrome, Edge, Firefox ou Safari.');}
  const r=new Blob([meta.bytes]).stream().pipeThrough(pipe).getReader();
  const out=new Uint8Array(meta.size);let used=0;
  try{for(;;){const {value,done}=await r.read();if(done)break;if(used+value.length>meta.size)throw bad();out.set(value,used);used+=value.length;}}
  finally{await r.cancel().catch(()=>{});r.releaseLock();}
  if(used!==meta.size)throw bad();
  return out;
 }
 function textXml(xml,limit){
  if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml))throw bad();
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  const rt=doc.documentElement,ns=rt.namespaceURI;
  if(rt.localName!=='document'||![W,WS].includes(ns)||doc.getElementsByTagName('parsererror').length)throw bad();
  const body=[...rt.children].find(e=>e.namespaceURI===ns&&e.localName==='body');if(!body)throw bad();
  const parts=[];let len=0;
  for(const p of body.getElementsByTagNameNS(ns,'p')){
   let removed=false;for(let a=p.parentElement;a&&a!==body;a=a.parentElement){if(a.namespaceURI===ns&&['del','moveFrom'].includes(a.localName)){removed=true;break;}}if(removed)continue;
   let row='';
   for(const n of p.getElementsByTagNameNS(ns,'*')){
    if(!['t','tab','br','cr'].includes(n.localName))continue;
    let skip=false;
    for(let a=n.parentElement;a&&a!==p;a=a.parentElement){if(a.namespaceURI===ns&&['p','del','moveFrom','instrText'].includes(a.localName)){skip=true;break;}}
    if(!skip)row+=n.localName==='t'?n.textContent:n.localName==='tab'?'\t':'\n';
    if(row.length>limit)throw new Error('O texto excede o limite deste campo. Selecione um trecho menor.');
   }
   len+=row.length+1;if(len>limit+1)throw new Error('O texto excede o limite deste campo. Selecione um trecho menor.');
   parts.push(row);
  }
  const text=parts.join('\n').trim();if(!text)throw new Error('Não há texto editável no DOCX. Imagens, fórmulas e elementos gráficos não são importados.');
  return text;
 }
 async function docx(file,limit=95000){
  if(!file||!/\.docx$/i.test(file.name)||file.size>ZIP_MAX)throw new Error('Selecione um documento Word .docx de até 8 MB.');
  const zip=locate(new Uint8Array(await file.arrayBuffer())), data=await decompress(zip);
  if(crc(data)!==zip.crc)throw bad();
  let xml;try{
    xml=(data[0]===255&&data[1]===254?new TextDecoder('utf-16le',{fatal:true}):data[0]===254&&data[1]===255?new TextDecoder('utf-16be',{fatal:true}):decoder).decode(data);
  }catch{throw bad();}
  return textXml(xml,limit);
 }
 window.DC15DocImport=Object.freeze({docx});
 const originalPrepare=qpPrepareView;
 const originalOpen=dcProofOpen;
 const ext=',.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
 function textLabels(html,ref){
  if(ref)return html.replace('PDF de referência (opcional)','PDF ou Word de referência (opcional)').replace('Importe texto selecionável no próprio navegador.','Importe um PDF com texto selecionável ou um Word (.docx) neste navegador.').replace('O PDF não vai para um servidor','O arquivo não vai para um servidor').replace('>Selecionar PDF<','>Selecionar PDF ou DOCX<').replace('accept=".pdf,application/pdf"', 'accept=".pdf,application/pdf'+ext+'"').replace('<p id="dcRefStatus" role="status"></p>', '<div id="dcRefStatus" role="status"></div>');
  return html.replace('PDF/TXT','PDF/DOCX/TXT').replace('Importar prova em PDF com texto ou TXT','Importar prova em PDF com texto, DOCX ou TXT').replace('accept=".pdf,.txt,application/pdf,text/plain"','accept=".pdf,.txt,application/pdf,text/plain'+ext+'"').replace('diagramação do PDF','diagramação do arquivo');
 }
 qpPrepareView=function(e){return textLabels(originalPrepare(e),true);};
 dcProofOpen=function(){
  const result=originalOpen.apply(this,arguments), f=$('dcPaperFile');
  if(f){
   f.accept='.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';
   const label=document.querySelector('label[for=dcPaperFile]');if(label)label.textContent='Importar prova em PDF com texto, DOCX ou TXT (opcional)';
   const opt=$('paper_sourceMode')?.querySelector('option[value=text]');if(opt)opt.textContent='Prova pronta: colar texto ou importar PDF/DOCX/TXT';
   const status=$('dcPaperFileStatus');if(status?.tagName==='P'){const div=document.createElement('div');div.id=status.id;div.setAttribute('role','status');status.replaceWith(div);}
   const small=f.parentElement?.querySelector('small');if(small)small.textContent='Importação somente de texto. Confira listas, tabelas, fórmulas e diagramação; reinsira as figuras necessárias.';
  }
  return result;
 };
 const states=new WeakMap();
 function stage(input,status,text,onApply){
  status.replaceChildren();
  const p=document.createElement('p');p.textContent='Texto extraído neste navegador. Você pode editá-lo abaixo, antes de usar. Nenhuma alteração foi feita no rascunho.';
  const label=document.createElement('label');label.textContent='Prévia do texto extraído';
  const editor=document.createElement('textarea');editor.value=text;editor.rows=8;editor.maxLength=input.id==='dcRefPdf'?60000:95000;label.append(editor);
  const apply=document.createElement('button');apply.type='button';apply.textContent='Usar texto da prévia';
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Descartar prévia';
  status.append(p,label,apply,cancel);
  apply.onclick=()=>onApply(editor.value.trim());
  cancel.onclick=()=>{states.delete(input);status.textContent='Prévia descartada. O rascunho foi preservado.';input.focus();};
 }
 document.addEventListener('change',async ev=>{
  const el=ev.target;if(el?.id!=='dcRefPdf'&&el?.id!=='dcPaperFile')return;
  ev.stopImmediatePropagation();
  const e=exam(),file=el.files?.[0],ref=el.id==='dcRefPdf',limit=ref?60000:95000;if(!e||!file)return;
  const status=$(ref?'dcRefStatus':'dcPaperFileStatus'),field=$(ref?'dcRefText':'paper_body');if(!status||!field)return;
  const token={},before=field.value;states.set(el,token);el.value='';status.textContent='Lendo o arquivo neste navegador…';
  const alive=()=>el.isConnected&&status.isConnected&&states.get(el)===token&&exam()?.id===e.id;
  try{
   let text='',note='';
   if(/\.docx$/i.test(file.name))text=await docx(file,limit);
   else if(/\.pdf$/i.test(file.name)){
    const data=await dcExtractPDF(file,limit);
    text=data.pages.map(({n,page})=>ref?'[Página '+n+']\n'+page:page).join('\n\n');
    if(data.pages.length<data.total)note=' '+(data.total-data.pages.length)+' página(s) não tinham texto selecionável.';
   }else if(!ref&&/\.txt$/i.test(file.name)&&file.size<=380000)text=(await file.text()).replace(/^\uFEFF/,'');
   else throw new Error('Formato não aceito ou arquivo muito grande. Use PDF com texto ou DOCX'+(ref?'.':'; TXT até 380 KB também é aceito.'));
   if(!text.trim()||text.length>limit)throw new Error('O texto está vazio ou excedeu o limite. Selecione um trecho menor.');
   if(!alive())return;
   stage(el,status,text,edited=>{
    if(!alive())return;
    if(!edited||edited.length>limit){toast('A prévia está vazia ou excedeu o limite.');return;}
    if(field.value!==before){toast('O rascunho foi editado depois da seleção. Reabra o arquivo para preservar essas mudanças.');return;}
    if(before.trim()&&!confirm('Substituir o texto atual pelo texto conferido na prévia?'))return;
    if(ref){e.paperReference={name:file.name.slice(0,180),text:edited};$('dcRefFileName').textContent=e.paperReference.name;}
    else{const p=dcProof(e);p.body=edited;dcProofReset(p);}
    field.value=edited;persist();states.delete(el);status.textContent='Texto aplicado ao rascunho. Confira antes de usar.'+note;field.focus();
   });
   if(note)status.firstChild.append(note);
  }catch(err){if(alive()){
   const message=err?.name==='PasswordException'?'PDF protegido por senha. Use uma cópia desbloqueada.':/Não encontrei texto selecionável/.test(err?.message||'')?'O PDF não contém texto selecionável. Use uma versão em PDF com texto ou um DOCX.':err?.message||'Não foi possível ler o arquivo.';
   status.textContent=message;
  }}
 },true);
 document.addEventListener('click',ev=>{if(ev.target.closest?.('#dcRefClear')){const el=$('dcRefPdf');if(el)states.delete(el);}},true);
 render();
})();

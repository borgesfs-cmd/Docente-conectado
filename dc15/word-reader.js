/* Leitor local de Word (.docx) e PowerPoint (.pptx): numeração automática,
   respostas destacadas e figuras. Nenhum arquivo sai do navegador. */
(() => {
 'use strict';
 const FILE_MAX=25*1024*1024, PART_MAX=6*1024*1024;
 const bad=()=>new Error('Arquivo inválido ou não compatível. Salve uma nova cópia em .docx ou .pptx e tente de novo.');
 function directory(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let end=-1;
  for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}
  if(end<0)throw bad();
  const count=v.getUint16(end+10,true),out=new Map();let c=v.getUint32(end+16,true);
  if(!count||count>4096)throw bad();
  for(let i=0;i<count;i++){
   if(c+46>b.length||v.getUint32(c,true)!==0x02014b50)throw bad();
   const n=v.getUint16(c+28,true),x=v.getUint16(c+30,true),k=v.getUint16(c+32,true);
   const name=new TextDecoder().decode(b.subarray(c+46,c+46+n));
   if(/(?:^|\/)vbaProject\.bin$/i.test(name))throw new Error('Arquivos com macros não são aceitos.');
   out.set(name,{flag:v.getUint16(c+8,true),method:v.getUint16(c+10,true),packed:v.getUint32(c+20,true),size:v.getUint32(c+24,true),at:v.getUint32(c+42,true)});
   c+=46+n+x+k;
  }
  return out;
 }
 async function part(b,meta){
  const xml=new TextDecoder().decode(await rawPart(b,meta));
  if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml))throw bad();
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.getElementsByTagName('parsererror').length)throw bad();
  return doc;
 }
 async function rawPart(b,meta){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if((meta.flag&1)||![0,8].includes(meta.method)||!meta.size||meta.size>PART_MAX||meta.at+30>b.length||v.getUint32(meta.at,true)!==0x04034b50)throw bad();
  const from=meta.at+30+v.getUint16(meta.at+26,true)+v.getUint16(meta.at+28,true),raw=b.subarray(from,from+meta.packed);
  if(from+meta.packed>b.length)throw bad();
  let data=raw;
  if(meta.method===8){
   if(typeof DecompressionStream==='undefined')throw new Error('Este navegador não lê arquivos do Word. Use uma versão atual do Chrome, Edge, Firefox ou Safari.');
   const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
   data=new Uint8Array(meta.size);let used=0;
   for(;;){const {value,done}=await reader.read();if(done)break;if(used+value.length>meta.size){await reader.cancel().catch(()=>{});throw bad();}data.set(value,used);used+=value.length;}
   if(used!==meta.size)throw bad();
  }
  return data;
 }
 async function open(file,ext){
  if(!file||!file.name.toLowerCase().endsWith(ext))throw bad();
  if(file.size>FILE_MAX)throw new Error('O arquivo precisa ter até 25 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  return {bytes,dir:directory(bytes)};
 }
 const kids=(n,name)=>n?[...n.children].filter(x=>x.localName===name):[];
 const kid=(n,name)=>kids(n,name)[0];
 const val=n=>n?[...n.attributes].find(a=>a.localName==='val')?.value??'':'';
 const attr=(n,name)=>[...(n?.attributes||[])].find(a=>a.localName===name)?.value;
 const roman=n=>[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s,[v,r])=>{while(n>=v){s+=r;n-=v;}return s;},'');
 const format=(fmt,n)=>fmt==='upperLetter'?String.fromCharCode(64+n):fmt==='lowerLetter'?String.fromCharCode(96+n):fmt==='upperRoman'?roman(n):fmt==='lowerRoman'?roman(n).toLowerCase():String(n);
 function levels(doc){
  const abstracts=new Map(),nums=new Map();if(!doc)return nums;
  const read=l=>({fmt:val(kid(l,'numFmt')),text:val(kid(l,'lvlText')),start:Number(val(kid(l,'start')))||1});
  for(const a of kids(doc.documentElement,'abstractNum'))abstracts.set(attr(a,'abstractNumId'),new Map(kids(a,'lvl').map(l=>[attr(l,'ilvl'),read(l)])));
  for(const n of kids(doc.documentElement,'num')){
   const map=new Map(abstracts.get(val(kid(n,'abstractNumId')))||[]);
   for(const o of kids(n,'lvlOverride')){const l=kid(o,'lvl');if(l)map.set(attr(o,'ilvl'),read(l));}
   nums.set(attr(n,'numId'),map);
  }
  return nums;
 }
 const heading=/^\s*quest(?:ão|ao)\s*(?:discursiva\s*)?(?:n[º°.o]\s*)?(\d{1,3})/i;
 /* Tabela simples (mesmo número de células, sem mescla nem figura) vira tabela na prova; as demais seguem como texto. */
 function simpleTable(t){
  if([...t.getElementsByTagNameNS('*','*')].some(n=>['tbl','drawing','pict','gridSpan','vMerge'].includes(n.localName)))return null;
  const rows=kids(t,'tr').map(r=>kids(r,'tc').map(c=>kids(c,'p').map(p=>[...p.getElementsByTagNameNS('*','t')].map(x=>x.textContent).join('')).join(' ').trim())),n=rows[0]?.length;
  return rows.length>=2&&rows.length<=45&&n>=2&&n<=8&&rows.every(r=>r.length===n&&r.every(v=>v.length<=420&&!heading.test(v)))&&rows[0].every(Boolean)?rows:null;
 }
 function paragraphs(body,nums){
  const out=[],count=new Map(),tables=new Map();
  for(const p of body.getElementsByTagNameNS('*','p')){
   if(p.namespaceURI!==body.namespaceURI)continue;
   let skip=false;for(let a=p.parentElement;a&&a!==body;a=a.parentElement)if(['del','moveFrom','txbxContent'].includes(a.localName)){skip=true;break;}
   if(skip)continue;
   let box=null;for(let a=p.parentElement;a&&a!==body;a=a.parentElement)if(a.localName==='tbl')box=a;
   if(box){if(!tables.has(box)){const rows=simpleTable(box);tables.set(box,rows);if(rows)out.push({text:'',marked:false,figure:false,rows,plain:rows.map(r=>r.join('\t')).join('\n')});}if(tables.get(box))continue;}
   let text='',flags='',figure=false;const images=[];
   for(const n of p.getElementsByTagNameNS('*','*')){
    if(['drawing','pict'].includes(n.localName)){const inside=[...n.getElementsByTagNameNS('*','*')].map(x=>x.localName);if(!inside.includes('txbxContent')||inside.includes('blip')||inside.includes('imagedata'))figure=true;continue;}
    if(['blip','imagedata'].includes(n.localName)){let old=false;for(let a=n.parentElement;a&&a!==p;a=a.parentElement)if(a.localName==='Fallback')old=true;const id=attr(n,'embed')||attr(n,'id');if(!old&&id){const cut=kid(n.parentElement,'srcRect');images.push({id,crop:cut?['l','t','r','b'].map(k=>Math.min(.95,Math.max(0,(Number(attr(cut,k))||0)/100000))):null});}continue;}
    if(n.namespaceURI!==body.namespaceURI||!['t','tab','br','cr'].includes(n.localName))continue;
    let run=null,no=false;
    for(let a=n.parentElement;a&&a!==p;a=a.parentElement){if(['del','moveFrom','txbxContent','pPr'].includes(a.localName)){no=true;break;}if(a.localName==='r'&&!run)run=a;}
    if(no)continue;
    if(n.localName!=='t'){text+=n.localName==='tab'?'\t':'\n';flags+='0';continue;}
    text+=n.textContent;
    const pr=kid(run,'rPr'),hl=val(kid(pr,'highlight')),fill=attr(kid(pr,'shd'),'fill');
    const on=(hl&&!['none','white'].includes(hl))||(fill&&!/^(?:auto|ffffff)$/i.test(fill));flags+=(on?'1':'0').repeat(n.textContent.length);
   }
   const original=text;let prefix='';
   if(heading.test(text))count.clear();
   const np=kid(kid(p,'pPr'),'numPr'),id=val(kid(np,'numId')),lv=val(kid(np,'ilvl'))||'0',level=nums.get(id)?.get(lv);
   if(text.trim()&&np&&id!=='0'&&level){
    if(level.fmt==='bullet')prefix='• ';
    else if(level.fmt&&level.fmt!=='none'&&/%\d/.test(level.text)){
     const key=id+':'+lv,n=count.has(key)?count.get(key)+1:level.start;count.set(key,n);
     prefix=level.text.replace(/%\d/g,format(level.fmt,n))+' ';
    }
   }
   /* Um parágrafo pode ter várias alternativas, separadas por quebra de linha ou coladas. */
   let at=0;original.split('\n').forEach((line,i)=>{
    const cuts=[0];if(/^\s*A\)/.test(line)){let from=1;for(const L of 'BCDE'){const k=line.indexOf(L+')',from);if(k<0)break;cuts.push(k);from=k+2;}if(cuts.length<3)cuts.length=1;}
    cuts.forEach((c,j)=>{
     const end=cuts[j+1]??line.length,piece=line.slice(c,end),solid=[...piece].map((ch,k)=>/\s/.test(ch)?'':flags[at+c+k]).join('');
     out.push({text:i||j?piece:(prefix?prefix+piece.trim():piece),marked:solid.length>0&&solid.split('1').length-1>solid.length*.6,figure:figure&&!i&&!j});
    });at+=line.length+1;
   });
   if(images.length)out.push({text:'',marked:false,figure:true,images});
  }
  return out;
 }
 /* Figura do arquivo, com o corte feito no Word, em tamanho que caiba no rascunho. */
 async function picture(data,name,crop,max){
  const type={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',bmp:'image/bmp',webp:'image/webp'}[name.split('.').pop().toLowerCase()];if(!type)return null;
  const bmp=await createImageBitmap(new Blob([data],{type})),[l,t,r,b]=crop||[0,0,0,0],sw=bmp.width*(1-l-r),sh=bmp.height*(1-t-b);if(sw<2||sh<2)return null;
  for(const width of [1200,900,700,520,400]){
   const k=Math.min(1,width/sw),c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw*k));c.height=Math.max(1,Math.round(sh*k));
   const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,bmp.width*l,bmp.height*t,sw,sh,0,0,c.width,c.height);
   for(const url of [c.toDataURL('image/png'),c.toDataURL('image/jpeg',.9),c.toDataURL('image/jpeg',.75)])if(url.length<=max)return url;
  }
  return null;
 }
 async function docxParagraphs(file,full=false){
  const {bytes,dir}=await open(file,'.docx'),main=dir.get('word/document.xml');if(!main)throw bad();
  const doc=await part(bytes,main),body=kid(doc.documentElement,'body');if(!body)throw bad();
  const num=dir.get('word/numbering.xml');
  const rows=paragraphs(body,levels(num?await part(bytes,num):null));
  if(!full)return rows.map(r=>r.rows?{...r,text:r.plain}:r).filter(r=>!r.images);
  const rels=dir.get('word/_rels/document.xml.rels'),target=new Map(rels?[...(await part(bytes,rels)).documentElement.children].map(r=>[attr(r,'Id'),attr(r,'Target')]):[]);
  const boxes=[...body.getElementsByTagNameNS('*','txbxContent')].filter(x=>{for(let a=x.parentElement;a;a=a.parentElement)if(a.localName==='Fallback')return false;return true;}).map(x=>[...x.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n').trim()).filter(Boolean);
  return {rows,boxes,image:async(im,max)=>{const name=String(target.get(im.id)||''),path=name.startsWith('/')?name.slice(1):'word/'+name,meta=dir.get(path);if(!meta)return null;try{return await picture(await rawPart(bytes,meta),path,im.crop,max);}catch{return null;}}};
 }
 async function readDocx(file){
  const text=(await docxParagraphs(file)).map(p=>p.text).join('\n').replace(/\n{3,}/g,'\n\n').trim();
  if(!text)throw new Error('Não há texto no documento.');return text;
 }
 /* Prova já pronta: separa capa, percepção, respostas destacadas e figuras. */
 async function readExam(file){
  const doc=await docxParagraphs(file,true);let rows=doc.rows;
  const all=rows.map(r=>r.text).join('\n'),first=rows.findIndex(r=>heading.test(r.text));
  const isAI=/avalia[çc][ãa]o interdisciplinar/i.test(all.slice(0,600));
  let cover=false,perception=false;
  if(first>0&&/PONTIF[ÍI]CIA UNIVERSIDADE|LEIA COM ATEN/i.test(rows.slice(0,first).map(r=>r.text).join(' '))){rows=rows.slice(first);cover=true;}
  const cut=rows.findIndex(r=>/percep[çc][ãa]o do aluno sobre a prova/i.test(r.text));
  if(cut>0){let to=cut;while(to>0&&(!rows[to-1].text.trim()||/^\s*(?:PONTIF[ÍI]CIA UNIVERSIDADE|PR[ÓO]-REITORIA|Coordena[çc][ãa]o de Apoio|Avalia[çc][ãa]o Interdisciplinar)/i.test(rows[to-1].text)))to--;rows=rows.slice(0,to);perception=true;}
  const key=[],figures=new Set(),assets=[];let q=0,nf=0,nt=0;
  const total=rows.reduce((n,r)=>n+(r.images?.length||0),0),each=Math.min(480000,Math.floor(1400000/Math.max(1,total)));
  for(const r of rows){
   const h=r.text.match(heading);if(h)q=Number(h[1]);
   if(r.rows){if(q&&assets.length<16){const ref='TABELA '+(++nt);assets.push({q,ref,type:'table',rows:r.rows});r.text='['+ref+']';}else r.text=r.plain;}
   if(r.images){const marks=[];for(const im of r.images){const url=q&&assets.length<16?await doc.image(im,each):null;if(!url){if(q)figures.add(q);continue;}const ref='FIGURA '+(++nf);assets.push({q,ref,type:'image',url,alt:'Figura '+nf+', questão '+q});marks.push('['+ref+']');}r.text=marks.join('\n');}
   else if(r.figure&&q&&!rows.some((x,i)=>x.images&&rows.slice(Math.max(0,i-12),i).includes(r)))figures.add(q);
   const a=r.text.match(/^\s*\(?([A-Ea-e])\)/);
   if(r.marked&&a&&q&&!key.some(k=>k.q===q))key.push({q,label:a[1].toUpperCase()});
  }
  const text=rows.map(r=>r.text.replace(/[ \t]+$/,'')).join('\n').replace(/\n{3,}/g,'\n\n').trim();
  if(!text)throw new Error('Não há texto no documento.');
  return {text,key,figures:[...figures],assets,boxes:doc.boxes,cover,perception,isAI};
 }
 async function readPptx(file){
  const {bytes,dir}=await open(file,'.pptx'),out=[];
  const slides=[...dir.keys()].map(k=>[k,k.match(/^ppt\/slides\/slide(\d+)\.xml$/)]).filter(x=>x[1]).sort((a,b)=>a[1][1]-b[1][1]);
  if(!slides.length)throw bad();if(slides.length>300)throw new Error('A apresentação tem mais de 300 slides.');
  for(const [name,m] of slides){
   const doc=await part(bytes,dir.get(name));
   const lines=[...doc.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('').trim()).filter(Boolean);
   if(lines.length)out.push('[Slide '+m[1]+']\n'+lines.join('\n'));
  }
  if(!out.length)throw new Error('Os slides não têm texto selecionável; podem ser imagens.');
  return out.join('\n\n');
 }
 window.DC15Word=Object.freeze({readDocx,readExam,readPptx});
})();

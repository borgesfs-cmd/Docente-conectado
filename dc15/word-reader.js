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
 /* Formatação: negrito 1, itálico 2, sublinhado 4, sobrescrito 8, subscrito 16, tachado 32. */
 const on=n=>!!n&&!/^(?:0|false|off|none)$/i.test(val(n)||'1');
 function styleBook(doc){
  const map=new Map();if(!doc)return {get:()=>[],base:()=>''};let normal='';
  for(const x of kids(doc.documentElement,'style')){const id=attr(x,'styleId');map.set(id,x);if(attr(x,'type')==='paragraph'&&/^(?:1|true)$/.test(attr(x,'default')||''))normal=id;}
  const chain=id=>{const out=[];for(let n=0;id&&map.has(id)&&n<12;n++){const x=map.get(id);out.push(x);id=val(kid(x,'basedOn'));}return out;};
  return {get:chain,base:()=>normal};
 }
 const nearest=(n,name)=>{for(let a=n.parentElement;a;a=a.parentElement)if(a.localName===name)return a;return null;};
 const old=n=>{for(let a=n.parentElement;a;a=a.parentElement)if(a.localName==='Fallback')return true;return false;};
 function runStyle(run,book,chain){
  const own=kid(run,'rPr'),char=book.get(val(kid(own,'rStyle'))),find=name=>{const d=kid(own,name);if(d)return d;for(const x of char){const c=kid(kid(x,'rPr'),name);if(c)return c;}for(const x of chain){const c=kid(kid(x,'rPr'),name);if(c)return c;}return null;};
  const v=val(find('vertAlign')),color=val(find('color'));
  return {flag:(on(find('b'))?1:0)|(on(find('i'))?2:0)|(find('u')&&on(find('u'))?4:0)|(v==='superscript'?8:0)|(v==='subscript'?16:0)|(on(find('strike'))?32:0),caps:on(find('caps')),size:Number(val(find('sz')))||0,color:/^(?:auto|000000)?$/i.test(color||'')?'':color.toLowerCase()};
 }
 const pack=codes=>{const out=[];for(const c of codes){const l=out.at(-1);if(l&&l[1]===c)l[0]++;else out.push([1,c]);}return out;};
 const paraChain=(p,book)=>book.get(val(kid(kid(p,'pPr'),'pStyle'))||book.base());
 function cellText(c,book){
  let text='',codes=[];const eq=[];for(const p of kids(c,'p')){const chain=paraChain(p,book);if(text){text+=' ';codes.push(0);}for(const x of p.getElementsByTagNameNS('*','*')){if(!['t','oMath'].includes(x.localName)||nearest(x,'del')||nearest(x,'oMath'))continue;if(x.localName==='oMath'){const tree=DC15Math.parse(x),t=DC15Math.linear(tree);if(t){eq.push([text.length,t.length,tree]);text+=t;codes.push(...Array(t.length).fill(0));}continue;}const st=runStyle(nearest(x,'r'),book,chain);text+=x.textContent;codes.push(...Array(x.textContent.length).fill(st.flag));}}
  const a=text.length-text.trimStart().length,t=text.trim();return {text:t,runs:pack(codes.slice(a,a+t.length)),eq:eq.map(([s,n,x])=>[s-a,n,x])};
 }
 /* Tabela vira tabela na prova, inclusive com células mescladas. Só uma coluna: é uma caixa de texto. */
 function tableOf(t,book){
  if([...t.getElementsByTagNameNS('*','*')].some(n=>['tbl','drawing','pict'].includes(n.localName)))return null;
  const trs=kids(t,'tr').map(r=>kids(r,'tc'));if(!trs.length)return null;if(trs.every(r=>r.length===1))return {box:true};
  const rows=[],fx=[],merge=[],openv=new Map();let width=0,bold=true;
  trs.forEach((cells,r)=>{
   let c=0;rows.push([]);
   cells.forEach(tc=>{
    const pr=kid(tc,'tcPr'),span=Math.max(1,Number(val(kid(pr,'gridSpan')))||1),vm=kid(pr,'vMerge'),x=cellText(tc,book);
    const go=vm&&!/restart/i.test(val(vm))&&openv.has(c);
    if(go){openv.get(c)[2]++;rows[r].push(...Array(span).fill(''));}
    else{rows[r].push(x.text,...Array(span-1).fill(''));if(x.runs.some(q=>q[1])||x.eq.length)fx.push([r,c,x.runs,x.eq]);if(!r&&x.text&&!x.runs.every(q=>q[1]&1))bold=false;const m=[r,c,1,span];if(vm)openv.set(c,m);else openv.delete(c);if(vm||span>1)merge.push(m);}
    c+=span;
   });width=Math.max(width,c);
  });
  if(rows.length<2||rows.length>45||width<2||width>8||rows.some(r=>r.length!==width||r.some(v=>v.length>420||heading.test(v))))return null;
  return {rows,fx,merge:merge.filter(m=>m[2]>1||m[3]>1),head:bold};
 }
 function layout(p,chain){
  const own=kid(p,'pPr'),all=[own,...chain.map(x=>kid(x,'pPr'))].filter(Boolean),ind=(...names)=>{for(const x of all)for(const n of names){const v=attr(kid(x,'ind'),n);if(v!==undefined&&v!=='')return Number(v)||0;}return 0;};
  let jc='';for(const x of all){jc=val(kid(x,'jc'));if(jc)break;}
  const hang=ind('hanging');return {a:jc==='center'?'c':['right','end'].includes(jc)?'r':['left','start'].includes(jc)?'l':'',l:Math.max(0,ind('left','start')),e:Math.max(0,ind('right','end')),f:hang?-hang:ind('firstLine')};
 }
 function paragraphs(body,nums,book=styleBook(null)){
  const out=[],count=new Map(),tables=new Map(),frames=new Map(),sizes=new Map();
  for(const p of body.getElementsByTagNameNS('*','p')){
   if(p.namespaceURI!==body.namespaceURI||old(p))continue;
   let skip=false,table=null,frame=null;for(let a=p.parentElement;a&&a!==body;a=a.parentElement){if(['del','moveFrom'].includes(a.localName))skip=true;if(a.localName==='tbl'&&!table)table=a;if(a.localName==='txbxContent'&&!frame)frame=a;}
   if(skip)continue;
   if(table){if(!tables.has(table)){const x=tableOf(table,book);tables.set(table,x);if(x?.rows)out.push({text:'',marked:false,figure:false,table:x,plain:x.rows.map(r=>r.join('\t')).join('\n')});else if(!x)out.push({text:'',marked:false,figure:false,loose:true});}const x=tables.get(table);if(x?.rows)continue;if(x?.box)frame=table;}
   if(frame&&!frames.has(frame))frames.set(frame,frames.size+1);
   const chain=paraChain(p,book),place=layout(p,chain),numbered=kid(kid(p,'pPr'),'numPr')||chain.map(x=>kid(kid(x,'pPr'),'numPr')).find(Boolean);
   let text='',flags='',figure=false;const images=[],codes=[],colors=[],eqs=[];
   for(const n of p.getElementsByTagNameNS('*','*')){
    if(!['drawing','pict','object','blip','imagedata','oMath','t','tab','br','cr'].includes(n.localName)||old(n)||nearest(n,'p')!==p&&n.localName!=='blip')continue;
    if(['drawing','pict','object'].includes(n.localName)){const inside=[...n.getElementsByTagNameNS('*','*')].map(x=>x.localName);if(!inside.includes('txbxContent')&&!inside.includes('blip')&&!inside.includes('imagedata')&&!inside.includes('line'))figure=true;continue;}
    if(['blip','imagedata'].includes(n.localName)){
     let host=n.parentElement;while(host&&!(host.localName==='p'&&host.namespaceURI===body.namespaceURI))host=host.parentElement;if(host!==p)continue;
     const id=attr(n,'embed')||attr(n,'id')||attr(n,'link');if(id){figure=true;const cut=kid(n.parentElement,'srcRect'),draw=nearest(n,'drawing'),alone=draw&&draw.getElementsByTagNameNS('*','blip').length===1,ext=alone?[...draw.getElementsByTagNameNS('*','extent')][0]:null,css=(nearest(n,'shape')?.getAttribute('style')||'').match(/(?:^|;)width:([\d.]+)pt/),doc=draw?[...draw.getElementsByTagNameNS('*','docPr')][0]:null;
      images.push({id,crop:cut?['l','t','r','b'].map(k=>Math.min(.95,Math.max(0,(Number(attr(cut,k))||0)/100000))):null,mm:ext?Math.round(Number(attr(ext,'cx'))/36000):css?Math.round(css[1]*.3528):0,alt:(attr(doc,'descr')||'').replace(/\s+/g,' ').trim().slice(0,240),a:place.a});}
     continue;
    }
    if(n.localName==='oMath'){if(nearest(n,'oMath')||nearest(n,'del'))continue;const tree=DC15Math.parse(n),t=DC15Math.linear(tree);if(!t)continue;if(nearest(n,'oMathPara')&&!place.a)place.a='c';eqs.push([text.length,t.length,tree]);text+=t;flags+='0'.repeat(t.length);for(let k=0;k<t.length;k++){codes.push(0);colors.push('');}continue;}
    if(n.namespaceURI!==body.namespaceURI)continue;
    let run=null,no=false;
    for(let a=n.parentElement;a&&a!==p;a=a.parentElement){if(['del','moveFrom','pPr'].includes(a.localName)){no=true;break;}if(a.localName==='r'&&!run)run=a;}
    if(no)continue;
    if(n.localName!=='t'){text+=n.localName==='tab'?'\t':'\n';flags+='0';codes.push(0);colors.push('');continue;}
    const st=runStyle(run,book,chain);let t=n.textContent;if(st.caps&&t.toLocaleUpperCase('pt-BR').length===t.length)t=t.toLocaleUpperCase('pt-BR');
    text+=t;for(let k=0;k<t.length;k++){codes.push(st.flag);colors.push(st.color);}if(st.size&&t.trim()){sizes.set(st.size,(sizes.get(st.size)||0)+t.length);place.z=place.z||new Map();place.z.set(st.size,(place.z.get(st.size)||0)+t.length);}
    const pr=kid(run,'rPr'),hl=val(kid(pr,'highlight')),fill=attr(kid(pr,'shd'),'fill');
    const lit=(hl&&!['none','white'].includes(hl))||(fill&&!/^(?:auto|ffffff)$/i.test(fill));flags+=(lit?'1':'0').repeat(t.length);
   }
   const original=text;let prefix='';
   if(heading.test(text))count.clear();
   const id=val(kid(numbered,'numId')),lv=val(kid(numbered,'ilvl'))||'0',level=nums.get(id)?.get(lv);
   if(text.trim()&&numbered&&id!=='0'&&level){
    if(level.fmt==='bullet')prefix='• ';
    else if(level.fmt&&level.fmt!=='none'&&/%\d/.test(level.text)){
     const key=id+':'+lv,n=count.has(key)?count.get(key)+1:level.start;count.set(key,n);
     prefix=level.text.replace(/%\d/g,format(level.fmt,n))+' ';
    }
   }
   const size=place.z?[...place.z].sort((a,b)=>b[1]-a[1])[0][0]:0;
   /* Um parágrafo pode ter várias alternativas, separadas por quebra de linha ou coladas. */
   let at=0;original.split('\n').forEach((line,i)=>{
    const cuts=[0];if(/^\s*A\)/.test(line)){let from=1;for(const L of 'BCDE'){let k=line.indexOf(L+')',from);while(k>0&&line[k-1]==='(')k=line.indexOf(L+')',k+2);if(k<0)break;cuts.push(k);from=k+2;}if(cuts.length<3)cuts.length=1;}
    cuts.forEach((c,j)=>{
     const end=cuts[j+1]??line.length,piece=line.slice(c,end),first=!i&&!j,solid=[...piece].map((ch,k)=>/\s/.test(ch)?'':flags[at+c+k]).join('');
     const lead=piece.length-piece.trimStart().length,clean=piece.trim(),code=codes.slice(at+c+lead,at+c+lead+clean.length),tint=colors.slice(at+c+lead,at+c+lead+clean.length),pre=first?prefix:'';
     out.push({text:pre?pre+clean:piece,marked:solid.length>0&&solid.split('1').length-1>solid.length*.6,figure:figure&&!images.length&&first,rich:{runs:pack([...Array(pre.length).fill(0),...code]),tint,a:place.a,l:prefix?0:place.l,e:place.e,f:first?(place.f||(/^\t/.test(piece)?567:0)):place.f<0?place.f:0,size,listed:!!prefix,eq:eqs.filter(([s,n])=>s>=at+c+lead&&s+n<=at+c+lead+clean.length).map(([s,n,x])=>[s-at-c-lead+pre.length,n,x]),box:frame?frames.get(frame):0}});
    });at+=line.length+1;
   });
   if(images.length)out.push({text:'',marked:false,figure:true,images});
  }
  const body0=[...sizes].sort((a,b)=>b[1]-a[1])[0]?.[0]||0;for(const r of out)if(r.rich)r.rich.small=!!(body0&&r.rich.size&&r.rich.size<=body0-2);
  return out;
 }
 /* WMF e EMF guardam, em geral, uma foto comum: extrai o mapa de bits quando ele é o desenho inteiro. */
 function bitmap(d){
  const v=new DataView(d.buffer,d.byteOffset,d.byteLength),found=[];let other=0;
  const dib=(at,len)=>{if(at+40>d.length)return;const h=v.getUint32(at,true);if(h<40||h>200)return;const bits=v.getUint16(at+14,true),comp=v.getUint32(at+16,true),used=v.getUint32(at+32,true),off=h+(comp===3&&h===40?12:0)+(bits<=8?(used||1<<bits)*4:used*4);found.push({at,len:Math.min(len,d.length-at),off,comp});};
  if(d.length>44&&v.getUint32(0,true)===1&&v.getUint32(40,true)===0x464D4520){
   for(let o=0,n=0;o+8<=d.length&&n<20000;n++){const t=v.getUint32(o,true),z=v.getUint32(o+4,true);if(z<8||o+z>d.length)break;const base=t===81||t===80?o+48:[76,77,114].includes(t)?o+84:0;
    if(base&&base+16<=o+z){const a=v.getUint32(base,true),b=v.getUint32(base+4,true),c=v.getUint32(base+8,true),e=v.getUint32(base+12,true);if(b&&e){dib(o+a,c+e-a);const x=found.at(-1);if(x)x.off=c-a;}}
    else if([2,3,4,5,6,42,43,44,54,55,56,83,84,85,86,87,88].includes(t))other++;if(t===14)break;o+=z;}
  }else{
   let o=v.getUint32(0,true)===0x9AC6CDD7?22:0;o+=v.getUint16(o+2,true)*2;
   for(let n=0;o+6<=d.length&&n<20000;n++){const z=v.getUint32(o,true)*2,t=v.getUint16(o+4,true);if(z<6||!t)break;if(t===0x0F43)dib(o+28,z-28);else if(t===0x0B41)dib(o+26,z-26);else if([0x0418,0x041B,0x0324,0x0325,0x0538,0x0521,0x0A32,0x0213].includes(t))other++;o+=z;}
  }
  found.sort((a,b)=>b.len-a.len);const x=found[0];if(!x||other||found.slice(1).some(y=>y.len>x.len*.2))return null;
  if(x.comp===4||x.comp===5)return new Blob([d.subarray(x.at+x.off,x.at+x.len)],{type:x.comp===4?'image/jpeg':'image/png'});
  const head=new Uint8Array(14),w=new DataView(head.buffer);head[0]=66;head[1]=77;w.setUint32(2,14+x.len,true);w.setUint32(10,14+x.off,true);return new Blob([head,d.subarray(x.at,x.at+x.len)],{type:'image/bmp'});
 }
 /* Figura do arquivo, com o corte feito no Word, em tamanho que caiba no rascunho. */
 async function picture(data,name,crop,max){
  const type={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',bmp:'image/bmp',webp:'image/webp'}[name.split('.').pop().toLowerCase()];const blob=type?new Blob([data],{type}):/\.(?:wmf|emf)$/i.test(name)?bitmap(data):null;if(!blob)return null;
  const bmp=await createImageBitmap(blob),[l,t,r,b]=crop||[0,0,0,0],sw=bmp.width*(1-l-r),sh=bmp.height*(1-t-b);if(sw<2||sh<2)return null;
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
  const st=dir.get('word/styles.xml'),book=styleBook(st?await part(bytes,st):null);
  const rows=paragraphs(body,levels(num?await part(bytes,num):null),book);
  if(!full)return rows.map(r=>r.table?{...r,text:r.plain}:r).filter(r=>!r.images&&!r.loose);
  const rels=dir.get('word/_rels/document.xml.rels'),target=new Map(rels?[...(await part(bytes,rels)).documentElement.children].map(r=>[attr(r,'Id'),attr(r,'Target')]):[]);
  return {rows,image:async(im,max)=>{const name=String(target.get(im.id)||''),path=name.startsWith('/')?name.slice(1):'word/'+name,meta=dir.get(path);if(!meta)return null;try{return await picture(await rawPart(bytes,meta),path,im.crop,max);}catch{return null;}}};
 }
 async function readDocx(file){
  const text=(await docxParagraphs(file)).map(p=>p.text).join('\n').replace(/\n{3,}/g,'\n\n').trim();
  if(!text)throw new Error('Não há texto no documento.');return text;
 }
 /* Uma única alternativa toda em negrito, sublinhada, em itálico ou colorida pode ser a marca do gabarito: o destaque não vai para a prova. */
 function hideAnswer(rows){
  const out=[];let q=0,set=[];
  const close=()=>{if(set.length>2)for(const [bit,name] of [[1,'negrito'],[4,'sublinhado'],[2,'itálico'],[32,'tachado']]){const hit=set.filter(x=>x.all(bit));if(hit.length===1){out.push({q:set[0].q,label:hit[0].label,name});hit[0].r.rich.runs=hit[0].r.rich.runs.map(([n,c])=>[n,c&~bit]);}}
   if(set.length>2){const hit=set.filter(x=>x.tint);if(hit.length===1)out.push({q:set[0].q,label:hit[0].label,name:'cor diferente'});}set=[];};
  for(const r of rows){
   const h=r.text.match(heading);if(h){close();q=Number(h[1]);}
   const t=r.text.trim(),m=t.match(/^\(?([A-Ea-e])[).]\s*/);if(!m||!r.rich||!q)continue;
   if(set.some(x=>x.label===m[1].toUpperCase()))close();
   const codes=r.rich.runs.flatMap(([n,c])=>Array(n).fill(c)),from=m[0].length,tint=r.rich.tint.slice(Math.max(0,from-(t.length-r.rich.tint.length)));
   set.push({q,r,label:m[1].toUpperCase(),all:bit=>t.length>from&&[...t].every((ch,i)=>i<from||/[\s.;,]/.test(ch)||(codes[i]&bit)),tint:tint.length>0&&tint.every(Boolean)});
  }
  close();return out;
 }
 /* Guarda só as linhas com formatação própria; a chave ignora número da questão, letra e pontuação. */
 const lineKey=t=>String(t||'').replace(/^\s*(?:quest(?:ão|ao)\s*(?:discursiva)?\s*(?:n[º°.o]\s*)?\d{1,3}|\d{1,3}\s*[.)-](?=\s)|\(?[A-Ea-e][).])/iu,'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
 function richLines(rows){
  const seen=new Map(),out=[];
  for(const r of rows)if(r.rich&&r.text.trim()){
   const t=r.text.trim(),top=heading.test(t),k=lineKey(top?t.replace(/\([^()]*(?:pontos?|pts?|\d,\d+|adaptad[ao]|enade)[^()]*\)/giu,' '):t);if(!k)continue;const o=seen.get(k)||0;seen.set(k,o+1);const x=r.rich,special=r.rich.listed||/^\(?[A-Ea-e][).]\s|^(?:I{1,3}|IV|VI{0,3}|IX|X)\s*[.)–-]/.test(t),l=special?0:x.l,f=special?0:x.f,runs=x.runs.some(z=>z[1])?x.runs:0;
   if(runs||x.eq?.length||['c','r','l'].includes(x.a)||l>=170||Math.abs(f)>=170&&(f>0||l>0)||x.e>=170||x.small||x.box)out.push({t,k,o,r:runs||0,a:x.a,l,e:x.e,f,s:x.small?1:0,b:x.box,...(x.eq?.length?{m:x.eq}:{})});
  }
  return out;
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
  const key=[],figures=new Set(),assets=[],loose=new Set(),boxed=new Set();let q=0,nf=0,nt=0;
  const total=rows.reduce((n,r)=>n+(r.images?.length||0),0),each=Math.min(480000,Math.floor(1400000/Math.max(1,total)));
  for(const r of rows){
   const h=r.text.match(heading);if(h)q=Number(h[1]);
   if(r.loose){if(q)loose.add(q);continue;}
   if(r.rich?.box&&r.text.trim()&&q)boxed.add(q);
   if(r.table){if(q&&assets.length<16){const ref='TABELA '+(++nt);assets.push({q,ref,type:'table',...r.table});r.text='['+ref+']';}else r.text=r.plain;}
   if(r.images){const marks=[];for(const im of r.images){const url=q&&assets.length<16?await doc.image(im,each):null;if(!url){if(q)figures.add(q);continue;}const ref='FIGURA '+(++nf);assets.push({q,ref,type:'image',url,alt:im.alt||'Figura '+nf+', questão '+q,mm:im.mm,align:im.a});marks.push('['+ref+']');}r.text=marks.join('\n');}
   else if(r.figure&&q)figures.add(q);
   const a=r.text.match(/^\s*\(?([A-Ea-e])\)/);
   if(r.marked&&a&&q&&!key.some(k=>k.q===q))key.push({q,label:a[1].toUpperCase()});
  }
  const suspects=hideAnswer(rows);
  const text=rows.map(r=>r.text.replace(/[ \t]+$/,'')).join('\n').replace(/\n{3,}/g,'\n\n').trim();
  if(!text)throw new Error('Não há texto no documento.');
  return {text,key,equations:rows.reduce((n,r)=>n+(r.rich?.eq?.length||0)+(r.table?.fx||[]).reduce((k,f)=>k+(f[3]?.length||0),0),0),figures:[...figures],assets,rich:richLines(rows),suspects,boxed:[...boxed],loose:[...loose],cover,perception,isAI};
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
 window.DC15Word=Object.freeze({readDocx,readExam,readPptx,lineKey});
})();

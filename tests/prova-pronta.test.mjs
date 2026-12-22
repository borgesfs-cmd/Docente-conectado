import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
let browser;before(async()=>{browser=await chromium.launch({executablePath:process.env.DC_CHROME||undefined});});after(async()=>{await browser?.close();});
const PNG='iVBORw0KGgoAAAANSUhEUgAAAAwAAAAMCAIAAADZF8uwAAAAGElEQVR4XmM8ISfHQAgwEVIAAqOK6B0EANgtARx5VDkdAAAAAElFTkSuQmCC';
async function start(t){
 const ctx=await browser.newContext();t.after(()=>ctx.close());const p=await ctx.newPage();p.setDefaultTimeout(7000);p.on('dialog',d=>d.accept());await p.goto(new URL('../dist/index.html',import.meta.url).href);
 const ack=async()=>{if(await p.locator('#dcWelcomeCheck').isVisible()){await p.locator('#dcWelcomeCheck').check();await p.locator('#dcWelcomeModal button:visible').last().click();}};await ack();await p.locator('#tab-questions').click();await ack();return p;
}
test('prova pronta: texto íntegro, figura e tabela na posição original e nota de elaboração declarada pelo professor',async t=>{
 const p=await start(t);
 const bytes=await p.evaluate(async png=>{
  const P=x=>'<w:p><w:r><w:t xml:space="preserve">'+x+'</w:t></w:r></w:p>',C=x=>'<w:tc>'+P(x)+'</w:tc>',R=(...x)=>'<w:tr>'+x.map(C).join('')+'</w:tr>';
  const pic='<w:p><w:r><w:drawing><a:blip r:embed="r1"/></w:drawing></w:r></w:p>';
  const body=P('Questão 1 (2,0 pontos)')+P('Texto antes — “aspas”, 50% e H2O.')+pic+P('Texto depois da figura.')+P('A) Um')+P('B) Dois')+P('C) Três')+P('D) Quatro')+P('Questão 2 (1,0 ponto)')+P('Observe a tabela.')+'<w:tbl>'+R('Grupo','Total')+R('X','10')+'</w:tbl>'+P('Explique o resultado.')+'<w:p><w:r><w:drawing><w:txbxContent>'+P('Texto em caixa')+'</w:txbxContent></w:drawing></w:r></w:p>';
  const ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  return [...new Uint8Array(await dcZipStore([['word/document.xml','<w:document '+ns+'><w:body>'+body+'</w:body></w:document>'],['word/_rels/document.xml.rels','<Relationships xmlns="x"><Relationship Id="r1" Target="media/i.png"/></Relationships>'],['word/media/i.png',Uint8Array.from(atob(png),c=>c.charCodeAt(0))]]).arrayBuffer())];
 },PNG);
 await p.locator('#dcOpenPaper').click();await p.evaluate(()=>{$('paperContentV14').hidden=false;});
 await p.locator('#dcPaperFile').setInputFiles({name:'prova.docx',mimeType:'application/octet-stream',buffer:Buffer.from(bytes)});
 const note=await p.locator('#dcPaperFileStatus p').innerText();assert.match(note,/1 figura\(s\) e 1 tabela\(s\)/);assert.match(note,/caixas \(questões 2\)/);assert.doesNotMatch(note,/Não consegui ler/);
 await p.getByRole('button',{name:'Usar texto da prévia'}).click();
 const r=await p.evaluate(()=>{const e=exam(),d=dcProof(e),w=document.createElement('div');w.innerHTML=dcProText(e,d,true);const tags=[...w.querySelector('section').children].map(x=>x.tagName+(x.textContent.includes('antes')?':antes':x.textContent.includes('depois')?':depois':''));const s=DC15Integrity.status(e,d);
  const issues=dcPaperIssues(e,d,false).filter(x=>/elaborada/.test(x)).length;d.body=d.body.replace('Dois','Dois!');const punct=DC15Integrity.status(e,d).ok;d.body=d.body.replace('Dois!','Outro');const edited=DC15Integrity.status(e,d).same;d.body=d.body.replace('Outro','Dois');
  return {tags,ok:s.ok,same:s.same,issues,punct,edited,text:w.textContent,cap:w.querySelectorAll('figcaption').length,cells:[...w.querySelectorAll('td,th')].map(x=>x.textContent)};});
 assert.deepEqual(r.tags,['H2','P:antes','FIGURE','P:depois','UL']);assert(r.ok&&r.same&&r.punct);assert.equal(r.edited,false);assert.equal(r.issues,1);assert.equal(r.cap,0);assert.deepEqual(r.cells,['Grupo','Total','X','10']);
 assert(r.text.includes('Texto antes — “aspas”, 50% e H2O.'));assert(!r.text.includes('[FIGURA'));
 await p.evaluate(()=>dcProofPreview(false));assert.match(await p.locator('.dc15-integrity').innerText(),/Texto preservado[\s\S]*igual ao do arquivo importado/);assert.equal(await p.locator('.exam-ai-note').count(),0);
 await p.getByLabel('Elaborei sem uso de IA').check();assert.match(await p.locator('.exam-ai-note').innerText(),/elaborada pelo professor responsável, sem uso de inteligência artificial/);
 await p.getByLabel('Usei IA como apoio e revisei').check();assert.match(await p.locator('.exam-ai-note').innerText(),/com apoio de inteligência artificial/);
});
test('conferência de integridade acusa linha perdida, figura removida e autoria do sistema aparece no rodapé',async t=>{
 const p=await start(t);
 const r=await p.evaluate(()=>{const e=exam(),d=dcProof(e);d.sourceMode='text';d.body='Questão 1. Primeira frase.\n[FIGURA 1]\nSegunda frase única.\nA) Um\nB) Dois';const lost=DC15Integrity.status(e,d);const old=dcProText;dcProText=(...a)=>old(...a).replace('Segunda frase única.','');const cut=DC15Integrity.status(e,d);dcProText=old;return {lost:lost.lost,ok:lost.ok,cut:cut.missing};});
 assert.deepEqual(r,{lost:['FIGURA 1'],ok:false,cut:['Segunda frase única.']});
 assert.match(await p.locator('footer').first().innerText(),/Autoria e concepção: Flávio da Silva Borges[\s\S]*© 2026 Flávio da Silva Borges\. Todos os direitos reservados/);
 const [a,c]=await p.evaluate(()=>['author','copyright'].map(n=>document.querySelector('meta[name='+n+']').content));assert.equal(a,'Flávio da Silva Borges');assert.match(c,/Todos os direitos reservados/);
});
test('Word: ênfases, citação recuada, caixa de texto, tabela mesclada, figura antiga (EMF) e resposta em negrito',async t=>{
 const p=await start(t);
 const bytes=await p.evaluate(async()=>{
  const R=(x,pr='')=>'<w:r><w:rPr>'+pr+'</w:rPr><w:t xml:space="preserve">'+x+'</w:t></w:r>',P=(inner,pr='')=>'<w:p><w:pPr>'+pr+'</w:pPr>'+inner+'</w:p>',T=(x,pr)=>P(R(x),pr);
  const tc=(x,pr='')=>'<w:tc><w:tcPr>'+pr+'</w:tcPr>'+T(x)+'</w:tc>',tr=(...c)=>'<w:tr>'+c.join('')+'</w:tr>';
  /* EMF com um único mapa de bits 2×2. */
  const dib=new Uint8Array(40+16),dv=new DataView(dib.buffer);dv.setUint32(0,40,true);dv.setInt32(4,2,true);dv.setInt32(8,2,true);dv.setUint16(12,1,true);dv.setUint16(14,24,true);dib.fill(200,40);
  const emf=new Uint8Array(88+80+dib.length+20),v=new DataView(emf.buffer);v.setUint32(0,1,true);v.setUint32(4,88,true);v.setUint32(40,0x464D4520,true);v.setUint32(88,81,true);v.setUint32(92,80+dib.length,true);v.setUint32(88+48,80,true);v.setUint32(88+52,40,true);v.setUint32(88+56,120,true);v.setUint32(88+60,16,true);emf.set(dib,168);v.setUint32(168+dib.length,14,true);v.setUint32(172+dib.length,20,true);
  const ext='<wp:inline><wp:extent cx="1440000" cy="720000"/><wp:docPr descr="Gráfico de teste"/><a:blip r:embed="r1"/></wp:inline>';
  const box=x=>'<w:r><mc:AlternateContent><mc:Choice><w:drawing><w:txbxContent>'+x+'</w:txbxContent></w:drawing></mc:Choice><mc:Fallback><w:pict><w:txbxContent>'+x+'</w:txbxContent></w:pict></mc:Fallback></mc:AlternateContent></w:r>';
  const body=T('QUESTÃO 1')+P(R('Segundo o autor, ')+R('nem todo','<w:b/>')+R(' caso de ')+R('burnout','<w:i/>')+R(' usa H')+R('2','<w:vertAlign w:val="subscript"/>')+R('O e m')+R('2','<w:vertAlign w:val="superscript"/>')+R('.','<w:u w:val="single"/>'),'<w:pStyle w:val="Sub"/>')
   +T('Citação longa recuada do autor.','<w:ind w:left="2268"/><w:jc w:val="both"/>')+P(box(T('Aviso na caixa')+T('Segunda linha da caixa')))+P('<w:r><w:drawing>'+ext+'</w:drawing></w:r>')
   +'<w:tbl>'+tr(tc('Grupo','<w:vMerge w:val="restart"/>'),tc('Resultados','<w:gridSpan w:val="2"/>'))+tr(tc('','<w:vMerge/>'),tc('Antes'),tc('Depois'))+tr(tc('X'),tc('1'),tc('2'))+'</w:tbl>'
   +T('A) Um caso')+P(R('B) Dois casos','<w:b/>'))+T('C) Três casos')+T('D) Quatro casos')
   +T('QUESTÃO 2')+T('Segundo o autor, nem todo caso.')+P(R('A) I'))+P(R('B) II'));
  const ns=['w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"','a="a"','wp="p"','mc="m"','r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'].map(x=>'xmlns:'+x).join(' ');
  return [...new Uint8Array(await dcZipStore([['word/document.xml','<w:document '+ns+'><w:body>'+body+'</w:body></w:document>'],['word/styles.xml','<w:styles '+ns+'><w:style w:type="paragraph" w:styleId="Base"><w:pPr><w:ind w:firstLine="567"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Sub"><w:basedOn w:val="Base"/></w:style></w:styles>'],['word/_rels/document.xml.rels','<Relationships xmlns="x"><Relationship Id="r1" Target="media/i.wmf"/></Relationships>'],['word/media/i.wmf',emf]]).arrayBuffer())];
 });
 await p.locator('#dcOpenPaper').click();await p.evaluate(()=>{$('paperContentV14').hidden=false;});
 await p.locator('#dcPaperFile').setInputFiles({name:'p.docx',mimeType:'application/octet-stream',buffer:Buffer.from(bytes)});
 const note=await p.locator('#dcPaperFileStatus p').innerText();assert.match(note,/na questão 1, só a alternativa B estava em negrito/);assert.match(note,/caixas \(questões 1\)/);assert.doesNotMatch(note,/Não consegui ler/);
 await p.getByRole('button',{name:'Usar texto da prévia'}).click();
 const r=await p.evaluate(async()=>{const e=exam(),d=dcProof(e),w=document.createElement('div');w.className='dc-paper';w.innerHTML=dcProText(e,d,true);document.body.append(w);const [one,two]=w.querySelectorAll('section'),ps=[...one.querySelectorAll('p')];
  const raw=new TextDecoder().decode(await(await dcWordDocument(e,d,true)).arrayBuffer());const img=one.querySelector('img');
  const out={ok:DC15Integrity.status(e,d).ok,p:ps[0].innerHTML,ind:ps.map(x=>x.dataset.ind||''),box:one.querySelector('.exam-box').innerText.split('\n').filter(Boolean),boxes:one.textContent.split('Aviso na caixa').length-1,alts:one.querySelector('.exam-alts').innerHTML,two:two.querySelector('p').innerHTML,cells:[...one.querySelectorAll('td,th')].map(x=>[x.textContent,x.rowSpan,x.colSpan].join('|')),mm:img.dataset.mm,alt:img.alt,
   word:[/<w:b\/>[^]{0,120}nem todo/,/<w:i\/>[^]{0,120}burnout/,/w:vertAlign w:val="subscript"/,/w:pBdr/,/w:gridSpan w:val="2"/,/w:vMerge w:val="restart"/,/<w:ind w:left="1250"/].map(x=>x.test(raw))};w.remove();return out;});
 assert(r.ok);assert.equal(r.p,'Segundo o autor, <strong>nem todo</strong> caso de <em>burnout</em> usa H<sub>2</sub>O e m<sup>2</sup><u>.</u>');
 assert.equal(r.ind[0],'0,567,0');assert.equal(r.ind[1],'1250,0,0');assert.deepEqual(r.box,['Aviso na caixa','Segunda linha da caixa']);assert.equal(r.boxes,1);
 assert.doesNotMatch(r.alts,/<strong>/);assert.equal(r.two,'Segundo o autor, nem todo caso.');assert.deepEqual(r.cells,['Grupo|2|1','Resultados|1|2','Antes|1|1','Depois|1|1','X|1|1','1|1|1','2|1|1']);
 assert.equal(r.mm,'40');assert.equal(r.alt,'Gráfico de teste');assert(r.word.every(Boolean),JSON.stringify(r.word));
});
test('Word: equações são desenhadas, voltam editáveis e nunca somem',async t=>{
 const p=await start(t);
 const bytes=await p.evaluate(async()=>{
  const r=x=>'<m:r><m:t>'+x+'</m:t></m:r>',e=(n,x)=>'<m:'+n+'>'+x+'</m:'+n+'>',M=x=>e('oMath',x),W=x=>'<w:r><w:t xml:space="preserve">'+x+'</w:t></w:r>',P=x=>'<w:p>'+x+'</w:p>';
  const frac=e('f',e('num',r('a+b'))+e('den',r('2'))),bar='<m:acc><m:accPr><m:chr m:val="&#x304;"/></m:accPr>'+e('e',r('x'))+'</m:acc>',odd='<m:novidade>'+e('e',r('z&lt;9'))+'</m:novidade>';
  const body=P(W('QUESTÃO 1'))+P(W('Seja ')+M(bar+r('=')+frac)+W(' a média.'))+P(e('oMathPara',M('<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr>'+e('deg','')+e('e',r('y'))+'</m:rad>')))+P(W('Outra: ')+M(odd))+P(W('A) ')+M(r('P(A)=')+frac))+P(W('B) ')+M(r('P(B)+P(C)')))+P(W('C) um'));
  const ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"';
  return [...new Uint8Array(await dcZipStore([['word/document.xml','<w:document '+ns+'><w:body>'+body+'</w:body></w:document>']]).arrayBuffer())];});
 await p.locator('#dcOpenPaper').click();await p.evaluate(()=>{$('paperContentV14').hidden=false;});await p.locator('#dcPaperFile').setInputFiles({name:'p.docx',mimeType:'application/octet-stream',buffer:Buffer.from(bytes)});
 assert.match(await p.locator('#dcPaperFileStatus p').innerText(),/5 equação\(ões\) do Word mantida/);await p.getByRole('button',{name:'Usar texto da prévia'}).click();
 const r=await p.evaluate(async()=>{const e=exam(),d=dcProof(e),w=document.createElement('div');w.innerHTML=dcProText(e,d,true);const raw=new TextDecoder().decode(await(await dcWordDocument(e,d,true)).arrayBuffer());
  const s=DC15Integrity.status(e,d),n=w.querySelectorAll('math').length,evil=DC15Math.html([{k:'r',t:'<img src=x onerror=alert(1)>'},{k:'acc',c:'<b>',a:[[]]}]);d.body=d.body.replace('(a+b)/2 a média','(a+c)/2 a média');const z=document.createElement('div');z.innerHTML=dcProText(e,d,true);
  return {ok:s.ok,n,body:d.body,alts:w.querySelectorAll('.exam-alts li').length,frac:!!w.querySelector('p mfrac'),big:w.querySelectorAll('math[displaystyle]').length,odd:w.textContent.includes('z<9'),word:[/<m:f><m:num>/,/<m:oMathPara/,/<m:rad><m:radPr><m:degHide/,/<m:acc>/].map(x=>x.test(raw)),evil:/<img|<b>/.test(evil),edited:z.textContent.includes('(a+c)/2 a média')};});
 assert(r.ok);assert.equal(r.n,5);assert.equal(r.alts,3);assert(r.frac&&r.odd&&r.edited);assert.equal(r.big,3);assert(r.word.every(Boolean),JSON.stringify(r.word));assert.equal(r.evil,false);assert.match(r.body,/x\u0304=/);
});

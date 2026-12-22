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
 const note=await p.locator('#dcPaperFileStatus p').innerText();assert.match(note,/1 figura\(s\) e 1 tabela\(s\)/);assert.match(note,/Texto em caixa/);assert.doesNotMatch(note,/reinserir/);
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

import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const fixture=new URL('../dist/index.html',import.meta.url).href;
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.DC_CHROME||undefined});});
after(async()=>{await browser?.close();});
async function start(t,questions=false,viewport){
 const ctx=await browser.newContext({viewport,acceptDownloads:true});
 t.after(()=>ctx.close());
 const p=await ctx.newPage();p.setDefaultTimeout(7000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 const net=[];p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url());});
 await p.goto(fixture);
 const ack=async()=>{if(await p.locator('#dcWelcomeCheck').isVisible()){await p.locator('#dcWelcomeCheck').check();await p.locator('#dcWelcomeModal button:visible').last().click();}};
 await ack();if(questions){await p.locator('#tab-questions').click();await ack();}
 t.after(()=>{assert.deepEqual(errors,[]);assert.deepEqual(net,[]);});
 return p;
}
test('calendário: Semana Santa, prévia, registros manuais e avaliação fora do calendário',async t=>{
 const p=await start(t), f=p.frames()[1];
 await f.getByRole('button',{name:'+ Criar plano'}).click();
 await f.evaluate(()=>{Object.assign(current(),{semester:'2027/1',start:'2027-03-22',end:'2027-03-29',weekdays:[1,4,5,6],lessons:2,minutes:50,schedule:[{date:'2027-03-25',manual:true,lessons:4,content:'Texto manual',manualReason:'Atividade autorizada'}]});current().assessments.push({date:'2027-03-26',title:'Avaliação fictícia',group:'N1',points:2});go('cronograma');generateSchedule();});
 assert.match(await f.locator('#modalBody').innerText(),/Semana Santa/);
 await f.getByRole('button',{name:'Confirmar e aplicar o calendário'}).click();
 await f.evaluate(()=>generateSchedule());
 assert.match(await f.locator('#modalBody').innerText(),/Avaliação fictícia/);
 await f.getByRole('button',{name:'Aplicar recálculo'}).click();
 assert.equal(await f.evaluate(()=>current().schedule.length),1);
 await f.locator('#dcCal15Allow0').check();await f.locator('#dcCal15Reason0').fill('Atividade experimental autorizada');
 await f.getByRole('button',{name:'Aplicar recálculo'}).click();
 const got=await f.evaluate(()=>({dates:current().schedule.map(r=>[r.date,r.lessons]),issues:validate(current()).map(x=>x.title)}));
 assert.deepEqual(got.dates,[['2027-03-22',2],['2027-03-25',4],['2027-03-29',2]]);
 assert(got.issues.includes('Avaliação em dia sem aula'));
 const other=await f.evaluate(()=>{const a=blank();Object.assign(a,{semester:'2028/1',start:'2028-03-20',end:'2028-03-27',weekdays:[1],lessons:2,minutes:50});return [dcCal15Applied(a),calculateSchedule(a).length];});
 assert.deepEqual(other,[false,2]);
});
test('sugestão por seção: não sobrescreve antes da confirmação',async t=>{
 const p=await start(t), f=p.frames()[1];await f.getByRole('button',{name:'+ Criar plano'}).click();
 await f.evaluate(()=>{Object.assign(current(),{ementa:'Competências fictícias: observação e comparação de resultados.',content:'Texto original.'});go('conteudo');});
 await f.getByRole('button',{name:'Comparar e editar sugestão'}).click();
 assert.equal(await f.locator('#dc15_original').inputValue(),'Texto original.');
 await f.locator('#dc15_draft').fill('Versão revisada pelo docente.');
 assert.equal(await f.evaluate(()=>current().content),'Texto original.');
 await f.getByRole('button',{name:'Aplicar somente este campo'}).click();
 assert.equal(await f.evaluate(()=>current().content),'Versão revisada pelo docente.');
});
function pdf(){
 const stream='BT /F1 16 Tf 72 700 Td (Referencia sintetica de teste) Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let out='%PDF-1.4\n';const x=[0];objects.forEach((obj,i)=>{x.push(out.length);out+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
 const offs=out.length;return Buffer.from(out+'xref\n0 '+x.length+'\n0000000000 65535 f \n'+x.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+x.length+' /Root 1 0 R >>\nstartxref\n'+offs+'\n%%EOF\n');
}
test('PDF e DOCX locais, prévia preservada, Word sem gabarito na versão discente',async t=>{
 const p=await start(t,true);
 await p.locator('#dcRefText').fill('Texto anterior.');
 await p.locator('#dcRefPdf').setInputFiles({name:'ficticio.pdf',mimeType:'application/pdf',buffer:pdf()});
 await p.locator('#dcRefStatus textarea').waitFor();
 assert.match(await p.locator('#dcRefStatus textarea').inputValue(),/Referencia sintetica/);
 await p.getByRole('button',{name:'Descartar prévia'}).click();
 assert.equal(await p.locator('#dcRefText').inputValue(),'Texto anterior.');
 const result=await p.evaluate(async()=>{
  const e=exam(); e.discipline='Disciplina fictícia';e.teacher='Pessoa fictícia';e.period='A01';const d=dcProof(e);
  Object.assign(d,{disciplineCode:'EXE001',body:'Questão 1 (10 pontos)\nEnunciado original para o teste fictício.',key:'MARCADOR-SOMENTE-DOCENTE',reviewed:true,totalChecked:true});
  const h=dcPaperArticle(e,d,false), h2=dcPaperArticle(e,d,true);
  const blob=await dcWordDocument(e,d,false);
  return {student:h.includes('MARCADOR-SOMENTE-DOCENTE'),teacher:h2.includes('MARCADOR-SOMENTE-DOCENTE'),bytes:[...new Uint8Array(await blob.arrayBuffer())]};
 });
 assert(!result.student&&result.teacher);
 const bin=Buffer.from(result.bytes);
 assert(!bin.includes(Buffer.from('MARCADOR-SOMENTE-DOCENTE')));
 await p.locator('#dcRefPdf').setInputFiles({name:'ficticio.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:bin});
 await p.locator('#dcRefStatus textarea').waitFor();
 assert.match(await p.locator('#dcRefStatus textarea').inputValue(),/Enunciado original/);
 assert.equal(await p.locator('#dcRefText').inputValue(),'Texto anterior.');
 await p.getByRole('button',{name:'Usar texto da prévia'}).click();
 assert.match(await p.locator('#dcRefText').inputValue(),/Enunciado original/);
});
test('banco: validação/importação em lote e acessibilidade do novo diálogo',async t=>{
 const p=await start(t,true,{width:390,height:850});await p.locator('[data-step="2"]').click();
 const sel=n=>p.locator('[data-dc15-bank="'+n+'"]');await sel('open-import').click();
 const q={tipo:'Objetiva',tema:'Ensino ativo',competencia:'Comparar dados',bloom:4,dificuldade:'Média',pontos:2,enunciado:'Um gráfico registra dados em duas situações.',comando:'Identifique a comparação pertinente.',alternativas:['Comparar médias','Excluir um conjunto','Ignorar a idade'],gabarito:'A'};
 await p.locator('#dc15BankRaw').fill(JSON.stringify({schemaVersion:1,questoes:[q,q,{...q,gabarito:'E'}]}));
 await sel('preview').click();
 assert.equal(await p.evaluate(()=>exam().items.length),0);
 await sel('commit').click();
 assert.equal(await p.evaluate(()=>exam().items.length),1);
 await sel('open-import').click();
 await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const axe=await p.evaluate(async()=>await window.axe.run('#dcModal',{runOnly:['label','button-name','form-field-multiple-labels','duplicate-id-active']}));
 assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
});

test('modo foco: etapa única, menu navegável e opções secundárias recolhidas',async t=>{
 const p=await start(t),f=p.frames()[1];
 await f.getByRole('button',{name:'+ Criar plano'}).click();
 assert(await f.locator('#sidebar').isHidden());
 await f.locator('#dc15_plan_menu_toggle').click();
 assert(await f.locator('#dc15_plan_menu').isVisible());
 await f.locator('#dc15_plan_menu').getByRole('button',{name:'Conteúdo programático'}).click();
 assert(await f.locator('#dc15_plan_menu').isHidden());
 assert.equal(await f.locator('#main .panel > h2').first().innerText(),'Conteúdo programático');
 assert(await f.locator('textarea[data-path="content"]').isVisible());
 assert(await f.getByRole('button',{name:'Copiar conteúdo'}).isHidden());
 await f.locator('.dc15-focus-more summary').click();
 assert(await f.getByRole('button',{name:'Copiar conteúdo'}).isVisible());
 await f.locator('textarea[data-path="content"]').fill('Exemplo de conteúdo preservado no foco.');
 await f.locator('#dc15_plan_menu_toggle').click();
 await f.locator('#dc15_plan_menu').getByRole('button',{name:'Metodologia',exact:true}).click();
 assert(await f.locator('textarea[data-path="content"]').count()===0);
 assert.match(await f.locator('#main .panel > h2').first().innerText(),/^Metodologia$/);
 assert.equal(await f.evaluate(()=>current().content),'Exemplo de conteúdo preservado no foco.');
});
test('avaliações: importar prova pronta em destaque, nova avaliação em gerenciamento',async t=>{
 const p=await start(t,true,{width:390,height:850});
 const importButton=p.getByRole('button',{name:'Importar prova para o modelo institucional'});
 assert(await importButton.isVisible());
 assert(await p.getByRole('button',{name:'Criar avaliação em branco'}).isHidden());
 await importButton.click();
 assert(await p.getByRole('dialog').locator('#paper_course').isVisible());
 assert(await p.locator('#paper_body').isHidden());
 await p.locator('#closeModal').click();
 await p.getByText('Gerenciar avaliações',{exact:true}).click();
 assert(await p.getByRole('button',{name:'Criar avaliação em branco'}).isVisible());
 const old=await p.evaluate(()=>exam().id);
 await p.getByRole('button',{name:'Criar avaliação em branco'}).click();
 assert.notEqual(await p.evaluate(()=>exam().id),old);
 assert(await p.getByRole('button',{name:'Criar avaliação em branco'}).isHidden());
});
test('importação do plano: diálogo e seletor de PDF não ficam cortados em telas baixas',async t=>{
 for(const [width,height] of [[1280,546],[390,620]]){
  const p=await start(t,false,{width,height}),f=p.frames()[1];
  await f.getByRole('button',{name:'Importar plano em PDF'}).click();
  await p.waitForFunction(()=>document.getElementById('planFrame').classList.contains('dc15-dialog-fills-screen'));
  const picture=await p.locator('#planFrame').boundingBox();assert(picture.y>=0&&picture.y+picture.height<=height+1);
  const modal=await f.locator('#modal').boundingBox();
  assert(modal.y>=0&&modal.y+modal.height<=height+1);
  const choose=f.getByRole('button',{name:'Selecionar PDF'}),chooser=p.waitForEvent('filechooser');
  await choose.click();
  const file=await chooser;await file.setFiles({name:'plano-ficticio.pdf',mimeType:'application/pdf',buffer:pdf()});
  await f.locator('#modalTitle').getByText(/Confira|Revisar|Não foi possível/).waitFor({timeout:9000});
  const review=await f.locator('#modal').boundingBox();assert(review.y>=0&&review.y+review.height<=height+1);
  await f.getByRole('button',{name:'Fechar janela'}).click();
  await p.waitForFunction(()=>!document.getElementById('planFrame').classList.contains('dc15-dialog-fills-screen'));
 }
});
test('PPC retirado não volta nas orientações nem em prompts novos',async t=>{
 const p=await start(t,true);
 const fresh=await p.evaluate(()=>({sources:window.DCGuide.sources,guide:dcGuidanceDetailsHTML('Psicologia'),prompt:qpBuildPrompt()}));
 assert.doesNotMatch(JSON.stringify(fresh),/2026-11-12\.docx|3\.4\.16 e 3\.14/);
 assert.match(fresh.prompt,/PPC aplicável à turma/);
 const plans=await p.frames()[1].evaluate(()=>views.referencias());
 assert.match(plans,/PPC 2023\.docx/);
 assert.match(plans,/23\/11\/2026/);
});
test('três fontes oficiais na base, sem associar DCNs de Psicologia a outro curso',async t=>{
 const p=await start(t,true),f=p.frames()[1];
 const x=await p.evaluate(()=>({
  ps:dcGuidanceDetailsHTML('Psicologia'),
  outro:dcGuidanceDetailsHTML('Administração'),
  prompt:qpBuildPrompt(),
  planoSig:qpSignature()
 }));
 assert.match(x.ps,/Base de referências oficiais/);
 for(const link of ['regimento-geral-23-2.pdf','252621-rces001-23/file','guia_de_elaboracao_revisao_de_itens_v1.pdf']){
  assert(x.ps.includes(link));
 }
 assert.doesNotMatch(x.outro,/252621-rces001-23/);
 assert.match(x.prompt,/REVISÃO DE ITENS — REFERÊNCIA TÉCNICA/);
 assert.match(x.prompt,/regimento-geral-23-2\.pdf/);
 assert.match(x.planoSig,/referencias-oficiais-v1/);
 const refs=await f.evaluate(()=>views.referencias());
 assert.match(refs,/Base de referências oficiais/);
 assert.match(refs,/PPC 2023\.docx/);
 assert.doesNotMatch(x.ps,/2026-11-12\.docx/);
});

test('PDI 2022–2026 aparece nos planos sem impor regras às avaliações',async t=>{
 const p=await start(t,true),f=p.frames()[1];
 const plans=await f.evaluate(()=>views.referencias());
 assert.match(plans,/PDI 2022–2026 • revisão de fevereiro de 2023/);
 assert.match(plans,/não é aplicado automaticamente ao planejamento de 2027/);
 const test=await p.evaluate(()=>({guide:dcGuidanceDetailsHTML('Psicologia'),prompt:qpBuildPrompt()}));
 assert.doesNotMatch(test.guide,/PDI 2022–2026/);
 assert.doesNotMatch(test.prompt,/PDI_2022_2026.pdf/);
});

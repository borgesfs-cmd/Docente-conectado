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
 await f.getByRole('button',{name:'Salvar e aplicar neste campo'}).click();
 assert.equal(await f.evaluate(()=>current().content),'Versão revisada pelo docente.');
});
test('objetivos: editar uma sugestão marca para salvar e aplica ao plano',async t=>{
 const p=await start(t),f=p.frames()[1];await f.getByRole('button',{name:'+ Criar plano'}).click();
 await f.evaluate(()=>{current().ementa='Análise de processos psicológicos e intervenção.';go('objetivos')});
 await f.getByRole('button',{name:'Ver sugestões editáveis'}).first().click();
 const edited='Objetivo geral revisado pelo professor.';
 await f.locator('#dc_goal_text_0').fill(edited);
 assert(await f.locator('#dc_goal_use_0').isChecked());
 await f.getByRole('button',{name:'Salvar alterações nos objetivos'}).click();
 assert.equal(await f.evaluate(()=>goalText(current().generalObjectives[0])),edited);
});
function pdf(){
 const stream='BT /F1 16 Tf 72 700 Td (Referencia sintetica de teste) Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let out='%PDF-1.4\n';const x=[0];objects.forEach((obj,i)=>{x.push(out.length);out+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
 const offs=out.length;return Buffer.from(out+'xref\n0 '+x.length+'\n0000000000 65535 f \n'+x.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+x.length+' /Root 1 0 R >>\nstartxref\n'+offs+'\n%%EOF\n');
}
test('PDF e DOCX locais, prévia preservada, Word sem gabarito na versão discente',async t=>{
 const p=await start(t,true);
 await p.getByText('Colar ou recortar um trecho específico (opcional)').click();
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
test('saída editável: aluno sem rótulo, versão docente separada e bloqueio de pendências',async t=>{
 const p=await start(t,true);
 await p.evaluate(()=>{
  const e=exam(),q=dcProof(e);
  Object.assign(e,{title:'Avaliação fictícia',course:'Psicologia',discipline:'Disciplina fictícia',teacher:'Docente fictício',period:'A01',target:'10'});
  Object.assign(q,{disciplineCode:'EX01',academicTerm:'2027/1',date:'2027-05-14',body:'Questão 1 (4 pontos)\nEnunciado original.\nA) A.\nB) B.\nResposta: B\n\nQuestão 2\nSegundo enunciado.',key:'MARCADOR DOCENTE',reviewed:true,totalChecked:true});
 });
 await p.getByRole('button',{name:'Importar prova para o modelo institucional'}).click();
 await p.locator('#dcContinueHeader').click();
 await p.getByRole('button',{name:'Conferir prova para o aluno'}).click();
 assert.equal(await p.locator('[data-paper-docx="student"]').count(),0);
 assert.match(await p.locator('#dcModalBody').innerText(),/Prova do aluno ainda não liberada/);
 assert.match(await p.locator('#dcModalBody').innerText(),/questões numeradas sem valor/);
 assert.doesNotMatch(await p.locator('#dcModalBody').innerText(),/Resposta: B/);
 await p.getByRole('button',{name:'Corrigir questões'}).click();
 assert(await p.locator('#paper_body').isVisible());
 await p.locator('#paper_body').fill('Questão 1 (4 pontos)\nEnunciado revisado.\nA) A.\nB) B.\n\nQuestão 2 (6 pontos)\nSegundo enunciado revisado.');
 await p.locator('[data-paper="reviewed"]').check();
 await p.locator('[data-paper="totalChecked"]').check();
 await p.getByRole('button',{name:'Conferir prova para o aluno'}).click();
 assert.equal(await p.locator('[data-paper-print=student]').count(),0);await p.getByLabel('Elaborei sem uso de IA').check();
 const student=await p.locator('#dcModalBody article').innerText();
 assert(!student.includes('Versão do estudante')&&!student.includes('Versão do aluno')&&!student.includes('MARCADOR DOCENTE'));
 assert.match(student,/Enunciado revisado/);
 await p.evaluate(()=>window.print=()=>{});await p.locator('[data-paper-print=student]').click();
 assert.doesNotMatch(await p.locator('#dcPrint').textContent(),/versão do estudante|versão do aluno|MARCADOR DOCENTE/i);
 const studentDoc=p.waitForEvent('download');await p.locator('[data-paper-docx="student"]').click();assert.equal((await studentDoc).suggestedFilename(),'Avaliacao_Estudante.docx');
 await p.getByRole('button',{name:'Conferir versão do professor'}).click();
 const teacher=await p.locator('#dcModalBody article').innerText();
 assert.match(teacher,/Versão do professor/i);assert.match(teacher,/MARCADOR DOCENTE/);
 const binaries=await p.evaluate(async()=>{
   const e=exam(),r=dcProof(e);
   const file=async t=>new TextDecoder().decode(await (await dcWordDocument(e,r,t)).arrayBuffer());
   const stu=await file(false),doc=await file(true);return {stuLabel:/VERSÃO (?:DO ESTUDANTE|DO ALUNO|DO PROFESSOR)/i.test(stu),stuKey:stu.includes('MARCADOR DOCENTE'),docLabel:doc.includes('VERSÃO DO PROFESSOR'),docKey:doc.includes('MARCADOR DOCENTE')};
 });
 assert.deepEqual(binaries,{stuLabel:false,stuKey:false,docLabel:true,docKey:true});
});
test('revisão de saída permite editar questão do banco e retornar à prévia',async t=>{
 const p=await start(t,true);
 await p.evaluate(()=>{
  const e=exam(),pr=dcProof(e),q=freshItem();
  Object.assign(e,{discipline:'Disciplina fictícia',teacher:'Docente fictício',period:'A01',target:'2'});
  Object.assign(pr,{sourceMode:'bank',disciplineCode:'EX02',academicTerm:'2027/1',date:'2027-05-14'});
  Object.assign(q,{type:'Discursiva',stem:'Enunciado anterior',command:'Responda',competency:'Comparar',points:2,expected:'Resposta esperada',rubric:'Rubrica'});
  e.items.push(q);
 });
 await p.getByRole('button',{name:'Importar prova para o modelo institucional'}).click();
 await p.locator('#dcContinueHeader').click();
 await p.getByRole('button',{name:'Conferir versão do professor'}).click();
 await p.getByRole('button',{name:'Corrigir questões'}).click();
 await p.getByRole('button',{name:'Editar questão 1'}).click();
 await p.locator('#i_stem').fill('Enunciado corrigido a partir da saída');
 await p.locator('[data-action=save-item]').click();
 assert.match(await p.locator('#dcModalBody article').innerText(),/Enunciado corrigido a partir da saída/);
});

test('saída confere numeração contínua e limites do semestre letivo',async t=>{
 const p=await start(t,true);
 const got=await p.evaluate(()=>{
  const e=exam(),q=dcProof(e);Object.assign(e,{discipline:'Disciplina fictícia',teacher:'Docente fictício',period:'A01',target:'10'});
  Object.assign(q,{aiNotice:'professor',disciplineCode:'EX03',academicTerm:'2027/1',date:'2027-08-04',body:'Questão 01 (5 pontos)\nEnunciado um.\n\nQuestão 03 (5 pontos)\nEnunciado três.',reviewed:true,totalChecked:true});
  const a=dcPaperIssues(e,q,false);
  q.body='Questão 01 (5 pontos)\nUm.\n\nQuestão 01 (5 pontos)\nDois.';q.date='2027-07-01';const b=dcPaperIssues(e,q,false);
  q.body='Questão 01 (5 pontos)\nUm.\n\nQuestão 02 (5 pontos)\nDois.';q.date='2027-08-04';q.academicTerm='2027/2';
  return {a,b,ok:dcPaperIssues(e,q,false),terms:['271','20271','2027/1','272','20272','2027/2','2027/3'].map(DC_TEST.dc15NormalizeTerm),months:['2027-02-01','2027-06-30','2027-07-01','2027-08-01','2027-12-31','2027-01-31','2027-02-30'].map(DC_TEST.inferredSemester)};
 });
 assert.match(got.a.join(' '),/sem lacunas/);assert.match(got.a.join(' '),/2027\/2/);
 assert.match(got.b.join(' '),/repetida/);assert.match(got.b.join(' '),/fevereiro e junho/);
 assert.deepEqual(got.ok,[]);
 assert.deepEqual(got.terms,['2027/1','2027/1','2027/1','2027/2','2027/2','2027/2','']);
 assert.deepEqual(got.months,['2027/1','2027/1','','2027/2','2027/2','','']);
});
test('troca de semestre não mantém o calendário antigo e sugestão não marca avaliação em feriado',async t=>{
 const p=await start(t),f=p.frames()[1];
 await f.evaluate(()=>{create();const p=current();Object.assign(p,{semester:'2027/1',start:'2027-02-15',end:'2027-06-26',weekdays:[1],lessons:2,minutes:50});reviewAcademicCalendar();document.getElementById('calendarStartChoice').value='keep';applyAcademicCalendar();update('semester','272');reviewAcademicCalendar();});
 const values=await f.locator('#calendarStartChoice option').evaluateAll(v=>v.map(x=>x.value));
 assert(!values.includes('keep'));assert(values.some(v=>v.startsWith('2027-08-')));
 await f.locator('#calendarStartChoice').selectOption(values.find(v=>v.startsWith('2027-08-')));
 await f.getByRole('button',{name:'Confirmar e aplicar o calendário'}).click();
 const got=await f.evaluate(()=>{
  const p=current(),result=[p.start,p.end,calculateSchedule(p)[0].date,dcCal15Applied(p)];
  Object.assign(p,{semester:'2027/1',start:'2027-02-15',end:'2027-06-26',content:'Conteúdo',schedule:[{date:'2027-03-25',manual:true,lessons:4,content:'Data manual'}],assessments:[{date:'2027-03-25',title:'Prova simulada',group:'N1',points:2}]});
  return [result,scheduleProposalRows(p)];
 });
 assert.match(got[0][0],/^2027-08-/);assert.match(got[0][1],/^2027-12-/);assert.match(got[0][2],/^2027-08-/);assert.equal(got[0][3],true);assert.deepEqual(got[1],[]);
});
test('anexos seguem o identificador da questão do banco após mudança de posição',async t=>{
 const p=await start(t,true);
 const found=await p.evaluate(()=>{
  const e=exam(),pr=dcProof(e);pr.sourceMode='bank';
  const a=freshItem(),b=freshItem(),c=freshItem();
  e.items=[a,b,c];e.paperAssets=[{id:'tab-001',q:2,scope:'bank',itemId:b.id,type:'table',caption:'Tabela de conferência fictícia',rows:[['A','B'],['1','2']]}];
  const before=[dcAssetsFor(e,1).length,dcAssetsFor(e,2).length,dcAssetsFor(e,3).length];
  e.items=[b,c];const after=[dcAssetsFor(e,1).length,dcAssetsFor(e,2).length];
  e.items=[c];return {before,after,removed:dcPaperIssues(e,pr,false).some(x=>x.includes('questão removida'))};
 });
 assert.deepEqual(found,{before:[0,1,0],after:[1,0],removed:true});
});
test('versão docente traz análise qualitativa editável, com 2027/1 inicial e sem vazar ao aluno',async t=>{
 const p=await start(t,true);
 const academic=await p.evaluate(()=>{
  const e=exam(),d=dcProof(e);Object.assign(e,{title:'Avaliação fictícia',course:'Psicologia',discipline:'Exemplo',teacher:'Docente fictício',period:'A01',target:'10'});
  Object.assign(d,{disciplineCode:'EX04',date:'2027-05-16',body:'Questão 1 (10 pontos)\nLeia o material.\nA) Primeira alternativa.\nB) Segunda alternativa.\nC) Terceira alternativa.',key:'Gabarito docente: A',reviewed:true,totalChecked:true});
  return d.academicTerm;
 });
 assert.equal(academic,'2027/1');
 await p.locator('#dcOpenPaper').click();
 assert.equal(await p.locator('#paper_academicTerm').inputValue(),'2027/1');
 await p.locator('#dcContinueHeader').click();
 await p.getByRole('button',{name:'Conferir versão do professor'}).click();
 assert.match(await p.locator('#dcModalBody article').innerText(),/Análise pedagógica e psicométrica da avaliação/i);
 assert.match(await p.locator('#dcModalBody article').innerText(),/dependem de respostas/);
 await p.getByRole('button',{name:'Editar análise da prova'}).click();
 await p.locator('#dc16Ped').fill('NOTA GERAL DOCENTE');
 await p.locator('#dc16ItemPed').fill('NOTA PEDAGÓGICA DOCENTE');
 await p.locator('#dc16ItemMeasure').fill('NOTA DE MEDIDA DOCENTE');
 await p.locator('#dc16Difficulty').selectOption('Média');
 await p.getByRole('button',{name:'Voltar à conferência docente'}).click();
 const teacher=await p.locator('#dcModalBody article').innerText();
 for(const val of ['NOTA GERAL DOCENTE','NOTA PEDAGÓGICA DOCENTE','NOTA DE MEDIDA DOCENTE','Média (não medida)'])assert(teacher.includes(val));
 const got=await p.evaluate(async()=>{
  const e=exam(),d=dcProof(e);
  const docente=new TextDecoder().decode(await (await dcWordDocument(e,d,true)).arrayBuffer());
  const aluno=new TextDecoder().decode(await (await dcWordDocument(e,d,false)).arrayBuffer());
  return {docente:docente.includes('NOTA PEDAGÓGICA DOCENTE'),aluno:aluno.includes('NOTA PEDAGÓGICA DOCENTE')||aluno.includes('Análise pedagógica e psicométrica')};
 });
 assert.deepEqual(got,{docente:true,aluno:false});
 await p.getByRole('button',{name:'Conferir prova para o aluno'}).click();
 assert.doesNotMatch(await p.locator('#dcModalBody article').innerText(),/NOTA (GERAL|PEDAGÓGICA)|Análise pedagógica e psicométrica/i);
 await p.getByRole('button',{name:'Conferir versão do professor'}).click();
 await p.getByRole('button',{name:'Editar análise da prova'}).click();
 await p.locator('#dc16Include').uncheck();
 await p.getByRole('button',{name:'Voltar à conferência docente'}).click();
 assert.doesNotMatch(await p.locator('#dcModalBody article').innerText(),/Análise pedagógica e psicométrica/i);
});

test('elaboração por IA local e prompt incluem recursos visuais solicitados',async t=>{
 const p=await start(t,true);
 const welcome=await p.evaluate(()=>dcWelcomeHTML('questions'));
 assert.match(welcome,/gerar um rascunho de questão com IA nesta interface/i);
 const got=await p.evaluate(()=>{
  const e=exam();e.content='Interpretação de dados fictícios';e.questionVisuals={chart:true,table:true,image:false,charge:true,details:'Criar uma tabela comparativa e uma charge curta.'};
  const view=qpPrepareView(e),prompt=qpBuildPrompt(e),rows=DC_TEST.dc15ChartRows('Grupo A; 2\nGrupo B; 5');
  return {local:view.includes('Gerar questões com IA'),alternate:!view.includes('Gerar rascunho com IA'),prompt:view.includes('Gerar prompt'),visual:view.includes('Wikimedia Commons'),promptText:prompt.includes('MATERIAIS VISUAIS SOLICITADOS PELO PROFESSOR')&&prompt.includes('uma tabela comparativa e uma charge curta'),rows,svg:DC_TEST.dc15ChartSvg('Dados de teste','bar',rows)};
 });
 assert(got.local&&got.alternate&&got.visual&&got.promptText);assert.equal(got.rows.length,2);assert.match(got.svg,/<svg/);assert.match(got.svg,/Grupo A/);
});

test('IA no plano gera uma sugestão editável de objetivo e salva somente após a ação docente',async t=>{
 const p=await start(t),f=p.frames()[1];await f.getByRole('button',{name:'+ Criar plano'}).click();
 await f.evaluate(()=>{Object.assign(current(),{ementa:'Análise de processos psicológicos e intervenção.'});go('objetivos');window.parent.dc15LastAIModel='modelo-de-teste';window.parent.dc15RunLocalModel=async(field,source)=>{window.parent.__aiCall={field,source};return 'Analisar criticamente os fundamentos da intervenção psicológica.'}});
 await f.getByRole('button',{name:'Ver sugestões editáveis'}).first().click();
 await f.locator('#dc15ObjectiveAIInstruction').fill('Enfatizar a análise crítica.');
 await f.getByRole('button',{name:'Sugerir objetivo com IA'}).click();
 await f.getByText(/Resposta de modelo-de-teste/).waitFor();
 await f.getByRole('button',{name:'Salvar alterações nos objetivos'}).click();
 const result=await f.evaluate(()=>({text:goalText(current().generalObjectives[0]),call:window.parent.__aiCall}));
 assert.equal(result.text,'Analisar criticamente os fundamentos da intervenção psicológica.');
 assert.equal(result.call.field,'Objetivo geral');assert.match(result.call.source,/Ementa:/);
});

test('IA em questões: rascunho só entra no banco após ação do professor',async t=>{
 const p=await start(t,true);
 await p.evaluate(()=>{const e=exam();Object.assign(e,{course:'Psicologia',discipline:'Disciplina fictícia',content:'Interpretação de resultados em contexto didático'});qpConfig(e).counts={objective:1,discursive:0,case:0};e.itemFormat='unica';persist();
  window.__calls=[];const W=n=>Array(n).fill('palavra').join(' ');
  window.dc15TaskAvailable=()=>true;window.dc15Task=async(task,payload)=>{window.__calls.push([task,payload]);if(task==='revisar'){const line=payload.questao.split('\n').find(l=>l.includes('CORRETA'));return {result:{respostaCorreta:line[0],raciocinio:'',alternativasFracas:[],enunciadoSuficiente:true,problemas:[]},model:'revisor'};}
   return {result:{tema:'T',competencia:'C',conteudosNecessarios:'',baseDificuldade:'',enunciado:W(100),comando:'Qual interpretação os dados sustentam?',justificativa:'J',alternativas:[0,1,2,3].map(i=>({texto:(i?'opção '+i:'opção CORRETA')+' '+W(12),correta:!i,erroConceitual:i?'confunde dois conceitos vizinhos':'',explicacao:W(14)}))},model:'autor'};};render();});
 await p.getByRole('button',{name:'Gerar questões com IA'}).click();
 await p.getByText('Questões prontas para a sua conferência.').waitFor();
 assert.equal(await p.evaluate(()=>exam().items.length),0);
 assert.match(await p.locator('#dc15GenList').innerText(),/Gabarito confirmado por outro modelo/);
 await p.getByRole('button',{name:'Guardar as questões marcadas'}).click();
 const r=await p.evaluate(()=>({item:exam().items[0],calls:window.__calls}));
 assert.equal(r.item.alternatives[Number(r.item.correct)].includes('CORRETA'),true);assert.equal(r.item.aiProvider,'Groq');assert.deepEqual(r.item.checks,{});
 assert.deepEqual(r.calls.map(c=>c[0]),['elaborar','revisar']);assert.match(r.calls[0][1].conteudos,/Interpretação de resultados/);assert.doesNotMatch(JSON.stringify(r.calls[1][1]),/confunde dois conceitos|gabarito/i);
});

test('gráfico nativo exige dados reais do professor e limita faixas inválidas',async t=>{
 const p=await start(t,true);
 const result=await p.evaluate(()=>{
  const valid=DC_TEST.dc15ChartRows('A; 0\nB; 12,5');
  let invalid='';try{DC_TEST.dc15ChartRows('A; desconhecido');}catch(e){invalid=e.message;}
  return {valid,invalid,svg:DC_TEST.dc15ChartSvg('Comparação','line',valid)};
 });
 assert.deepEqual(result.valid,[['A',0],['B',12.5]]);assert.match(result.invalid,/número válido/);assert.match(result.svg,/polyline/);
});

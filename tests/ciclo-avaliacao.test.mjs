import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const fixture=new URL('../dist/index.html',import.meta.url).href;
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.DC_CHROME||undefined});});
after(async()=>{await browser?.close();});
async function start(t,viewport){
 const ctx=await browser.newContext({viewport});t.after(()=>ctx.close());
 const p=await ctx.newPage();p.setDefaultTimeout(7000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(fixture);
 const ack=async()=>{if(await p.locator('#dcWelcomeCheck').isVisible()){await p.locator('#dcWelcomeCheck').check();await p.locator('#dcWelcomeModal button:visible').last().click();}};
 await ack();await p.locator('#tab-questions').click();await ack();t.after(()=>assert.deepEqual(errors,[]));return p;
}
const setup=(p,extra={})=>p.evaluate(x=>{const e=exam();Object.assign(e,{course:'Psicologia',discipline:'Disciplina fictícia',teacher:'Docente fictício',period:'A01',content:'Reforçamento e extinção',target:'6'},x);qpConfig(e).counts={objective:2,discursive:1,case:0};persist();render();},extra);
const answer=`Claro! Aqui estão as questões:

\`\`\`
### QUESTÃO OBJETIVA
**TEMA:** Reforçamento
COMPETÊNCIA: Aplicar conceitos
BLOOM: 3
DIFICULDADE: Fácil
ENUNCIADO: Um rato pressiona a barra e recebe água.
Fonte: exemplo fictício.
COMANDO: Qual operação ocorreu?
A) Reforçamento positivo
B) Reforçamento negativo
C) Punição positiva
D) Extinção
GABARITO: Letra A
JUSTIFICATIVA: Há acréscimo de estímulo.
DISTRATORES: B) confunde remoção.
C) confunde punição.
### FIM

### QUESTÃO OBJETIVA
ENUNCIADO: Segunda situação fictícia. Assinale a opção adequada:
A) Primeira opção (correta)
B) Segunda opção
C) Terceira opção
D) Quarta opção
### FIM

### QUESTÃO DISCURSIVA
ENUNCIADO: Uma criança deixa de receber atenção por birras.
COMANDO: Com base na situação, faça o que se pede nos itens a seguir.
a) Descreva o efeito inicial. (valor: 1,0 ponto)
b) Explique o efeito posterior. (valor: 1,0 ponto)
PADRÃO DE RESPOSTA: a) Aumento. b) Redução.
RUBRICA: Total, parcial e nula por item.
### FIM
\`\`\``;

test('QA-01/02: pedido curto, resposta colada inteira, prévia e banco',async t=>{
 const p=await start(t);await setup(p);
 await p.getByRole('button',{name:/Gerar prompt/}).click();
 const prompt=await p.evaluate(()=>exam().generatedPrompt);
 assert(prompt.length<4000);assert.match(prompt,/GABARITO/);assert.match(prompt,/modelo do Enade/);assert.match(prompt,/4 alternativas \(A a D\)/);assert.doesNotMatch(prompt,/versão do estudante|matriz final/i);
 await p.locator('#dc15PasteRaw').fill(answer);await p.getByRole('button',{name:'Ler questões'}).click();
 assert.match(await p.locator('#dc15PasteStatus').innerText(),/3 questão\(ões\) pronta/);
 assert.equal(await p.evaluate(()=>exam().items.length),0);
 await p.getByRole('button',{name:'Guardar as questões marcadas'}).click();
 const items=await p.evaluate(()=>exam().items);
 assert.deepEqual(items.map(q=>[q.type,q.correct,q.points]),[['Objetiva','0',2],['Objetiva','0',2],['Discursiva','',2]]);
 assert.match(items[0].stem,/Fonte: exemplo/);assert.equal(items[1].alternatives[0],'Primeira opção');assert.equal(items[1].command,'Assinale a opção adequada:');
 assert.match(items[2].command,/b\) Explique/);assert(items.every(q=>!Object.keys(q.checks).length));
});
test('QA-02: questão incompleta não entra e gera pedido de correção; JSON com crases é aceito',async t=>{
 const p=await start(t);await setup(p);
 const r=await p.evaluate(()=>({
  bad:DC15Paste.parse('### QUESTÃO OBJETIVA\nENUNCIADO: Situação.\nCOMANDO: Qual?\nA) Um\nB) Dois\nC) Três\nD) Quatro\n### FIM').map(x=>x.error),
  json:DC15Paste.parse('Segue:\n```json\n{"schemaVersion":1,"questoes":[{"tipo":"Objetiva","bloom":3,"dificuldade":"Média","pontos":1,"enunciado":"S","comando":"C?","alternativas":["a","b","c","d","e"],"gabarito":"E"}]}\n```').map(x=>x.q?.correct),
  fail:(()=>{try{DC15Paste.parse('não há nada aqui');}catch(e){return e.message;}})()}));
 assert.deepEqual(r.bad,['falta o gabarito']);assert.deepEqual(r.json,['4']);assert.match(r.fail,/Não reconheci/);
});
test('4 ou 5 alternativas: a escolha altera o pedido e avisa quando a resposta diverge',async t=>{
 const p=await start(t);await setup(p);
 await p.locator('input[name=dc15OptionCount][value="5"]').check();
 await p.getByRole('button',{name:/Gerar prompt/}).click();
 const prompt=await p.evaluate(()=>exam().generatedPrompt);assert.match(prompt,/5 alternativas \(A a E\)/);assert.match(prompt,/\nE\) \nGABARITO/);
 await p.locator('#dc15PasteRaw').fill(answer);await p.getByRole('button',{name:'Ler questões'}).click();
 assert.match(await p.locator('#dc15PasteStatus').innerText(),/2 não tem\(têm\) 5 alternativas/);
});
test('materiais: vários arquivos, slides e trechos relevantes no pedido',async t=>{
 const p=await start(t,{width:390,height:850});await setup(p,{content:'extinção operante'});
 const pptx=Buffer.from(await p.evaluate(async()=>{const s=x=>'<p:sld xmlns:p="p" xmlns:a="a"><a:p><a:r><a:t>'+x+'</a:t></a:r></a:p></p:sld>';return [...new Uint8Array(await dcZipStore([['ppt/slides/slide2.xml',s('Segundo slide')],['ppt/slides/slide1.xml',s('Extinção operante no slide')]]).arrayBuffer())];}));
 await p.locator('#dc15MaterialFile').setInputFiles([{name:'aula.pptx',mimeType:'application/octet-stream',buffer:pptx},{name:'texto.txt',mimeType:'text/plain',buffer:Buffer.from(('Parágrafo sem relação com o tema. '.repeat(20)+'\n').repeat(150)+'MARCADOR: a extinção operante suspende o reforçador.\n'+('Outro assunto distante. '.repeat(25)+'\n').repeat(60))},{name:'antigo.doc',mimeType:'application/msword',buffer:Buffer.from('x')}]);
 await p.getByText(/antigo\.doc: Formato antigo/).waitFor();
 const r=await p.evaluate(()=>({names:exam().materials.map(m=>m.name),prompt:DC15Paste.build(),overflow:document.documentElement.scrollWidth}));
 assert.deepEqual(r.names,['aula.pptx','texto.txt']);assert(r.prompt.indexOf('Extinção operante no slide')<r.prompt.indexOf('Segundo slide'));assert.match(r.prompt,/MARCADOR/);assert(r.prompt.length<17000);assert.equal(r.overflow,390);
 await p.getByRole('button',{name:'Remover aula.pptx'}).click();assert.equal(await p.evaluate(()=>exam().materials.length),1);
});
test('QA-06: resposta marcada bloqueia a versão do aluno e vai para o gabarito',async t=>{
 const p=await start(t);
 const r=await p.evaluate(()=>{
  const e=exam(),d=dcProof(e);Object.assign(e,{course:'Psicologia',discipline:'D',teacher:'P',period:'A01',target:'5'});
  Object.assign(d,{aiNotice:'professor',disciplineCode:'X1',academicTerm:'2027/1',date:'2027-04-05',reviewed:true,totalChecked:true,body:'1) Primeira pergunta? (2,0)\na) um\nb) dois (correta)\nc) três\n\nQuestão 2 - Segunda. Valor: 3,0\nA) x ✅\nB) y'});
  const before=dcPaperIssues(e,d,false),html=dcPaperArticle(e,d,false),s=DC15Rules.separate(d.body);d.body=s.body;
  return {before,leak:/correta|✅/.test(html),key:s.key,after:dcPaperIssues(e,d,false),items:dcProLines(d.body).items.map(q=>[q.num,q.points,q.alts.length]),clean:DC15Rules.scan('Assinale a alternativa correta:\nA) A resposta correta depende do caso.').length};
 });
 assert(r.before.some(x=>/resposta marcada em: questão 1, alternativa B/.test(x)));assert(!r.leak);assert.deepEqual(r.key,[{q:1,label:'B'},{q:2,label:'A'}]);
 assert.deepEqual(r.after,[]);assert.deepEqual(r.items,[[1,'2,0',3],[2,'3,0',2]]);assert.equal(r.clean,0);
});
test('conferência das questões permanece ao mudar valor, duração e instruções',async t=>{
 const p=await start(t);
 await p.evaluate(()=>{const e=exam(),q=freshItem();e.discipline='D';Object.assign(q,{type:'Discursiva',stem:'S',command:'C',points:2,expected:'R',rubric:'K'});for(const [k] of criteria)q.checks[k]=true;e.items.push(q);dcProof(e).sourceMode='bank';persist();});
 await p.getByRole('button',{name:'Importar prova para o modelo institucional'}).click();
 await p.locator('#paper_target').fill('2');await p.locator('#paper_duration').fill('90');await p.locator('#dcContinueHeader').click();await p.locator('#paper_instructions').fill('Leia.');
 assert(await p.evaluate(()=>criteria.every(([k])=>exam().items[0].checks[k])));
 await p.locator('#paper_discipline').fill('Outra');assert(await p.evaluate(()=>!Object.keys(exam().items[0].checks).length));
});
const docx=(p,body,numbering)=>p.evaluate(async([b,n])=>{const w='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';return [...new Uint8Array(await dcZipStore([['word/document.xml','<w:document '+w+'><w:body>'+b+'</w:body></w:document>'],['word/numbering.xml','<w:numbering '+w+'>'+n+'</w:numbering>']]).arrayBuffer())];},[body,numbering]);
test('Word: letras automáticas, destaque amarelo, capa e percepção',async t=>{
 const p=await start(t),par=(x,o={})=>'<w:p>'+(o.n?'<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>':'')+(o.fig?'<w:r><w:drawing/></w:r>':'')+'<w:r>'+(o.h?'<w:rPr><w:highlight w:val="yellow"/></w:rPr>':'')+'<w:t>'+x+'</w:t></w:r></w:p>';
 const body=[par('PONTIFÍCIA UNIVERSIDADE CATÓLICA DE GOIÁS'),par('Avaliação Interdisciplinar 2026/1'),par('LEIA COM ATENÇÃO'),par('QUESTÃO 01 (Adaptado Enade 2025)'),par('Texto um.',{fig:true}),par('Alfa',{n:1}),par('Beta',{n:1,h:1}),par('Gama',{n:1}),par('Delta',{n:1}),par('QUESTÃO 02'),par('Texto dois.'),par('A) I e III.B) I e IV.C) II e III.D) II e IV.'),par('PONTIFÍCIA UNIVERSIDADE CATÓLICA DE GOIÁS'),par('PERCEPÇÃO DO ALUNO SOBRE A PROVA'),par('QUESTÃO 03'),par('Grau?')].join('');
 const num='<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="upperLetter"/><w:lvlText w:val="%1)"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>';
 const bytes=Buffer.from(await docx(p,body,num));
 await p.getByRole('button',{name:'Importar prova para o modelo institucional'}).click();await p.locator('#dcContinueHeader').click();
 await p.locator('#dcPaperFile').setInputFiles({name:'prova.docx',mimeType:'application/octet-stream',buffer:bytes});
 await p.getByRole('button',{name:'Usar texto da prévia'}).click();
 const r=await p.evaluate(()=>{const d=dcProof();return {key:d.key,model:d.model,items:dcProLines(d.body).items.map(q=>[q.num,q.tag,q.alts.map(a=>a.label+a.lines.join(' '))])};});
 assert.equal(r.key,'GABARITO\nQuestão 1: B');assert.equal(r.model,'ai');
 assert.deepEqual(r.items,[[1,'Adaptado Enade 2025',['AAlfa','BBeta','CGama','DDelta']],[2,'',['AI e III.','BI e IV.','CII e III.','DII e IV.']]]);
 assert.match(await p.locator('#dcPaperFileStatus').innerText(),/figuras das questões 1/);
});
test('modelo institucional: duas colunas, margens, rodapé, discursiva com 15 linhas e sem gabarito',async t=>{
 const p=await start(t);
 const r=await p.evaluate(async()=>{
  const e=exam(),d=dcProof(e);Object.assign(e,{course:'Psicologia',discipline:'D',teacher:'P',period:'4º período',duration:'180'});
  const ok=q=>{for(const [k] of criteria)q.checks[k]=true;return q;};
  e.items=[ok(Object.assign(freshItem(),{type:'Objetiva',stem:'S',command:'C?',alternatives:['a','b','c','d',''],correct:'1',competency:'K',justification:'SEGREDO',distractors:'SEGREDO',points:1})),ok(Object.assign(freshItem(),{type:'Discursiva',stem:'T',command:'Faça:\na) x (valor: 2,0 pontos)',expected:'SEGREDO',rubric:'SEGREDO',competency:'K',points:2}))];
  Object.assign(d,{model:'ai',sourceMode:'bank',academicTerm:'2027/1',shift:'Noturno',general:'1'});
  const html=dcPaperArticle(e,d,false),raw=new TextDecoder().decode(await(await dcWordDocument(e,d,false)).arrayBuffer());
  return {issues:dcPaperIssues(e,d,false),html,two:raw.includes('w:num="2"'),margin:raw.includes('w:top="851" w:right="851" w:bottom="1418" w:left="851"'),foot:raw.includes('PSICOLOGIA – 4º PERÍODO – NOTURNO'),leak:raw.includes('SEGREDO')||html.includes('SEGREDO')};
 });
 assert.deepEqual(r.issues,[]);assert(r.two&&r.margin&&r.foot&&!r.leak);
 assert.match(r.html,/07 \(sete\) questões/);assert.match(r.html,/Questão discursiva 02/);assert.match(r.html,/Questão 01 \(FORMAÇÃO GERAL\)/);assert.match(r.html,/PERCEPÇÃO DO ALUNO/);
 assert.equal((r.html.match(/<tr><td>\d+<\/td><td><\/td><\/tr>/g)||[]).length,15);
});
test('endpoint: caminho do módulo compartilhado existe na estrutura publicada',()=>{
 const src=readFileSync(new URL('../api/ai/generate.js',import.meta.url),'utf8'),rel=src.match(/^import '([^']+)'/)[1];
 assert.doesNotThrow(()=>readFileSync(new URL(rel,new URL('../api/ai/generate.js',import.meta.url))));
});
test('título da prova sai centralizado na tela e no Word, nas duas versões',async t=>{
 const ctx=await browser.newContext();t.after(()=>ctx.close());const p=await ctx.newPage();p.on('dialog',d=>d.accept());await p.goto(new URL('../dist/index.html',import.meta.url).href);
 const r=await p.evaluate(async()=>{const e=exam();e.title='Prova de SUAS e SUS';const d=dcProof(e),out=[];Object.assign(d,{sourceMode:'text',body:'Questão 1. Texto fictício.\nA) Um\nB) Dois\nC) Três\nD) Quatro'});for(const teacher of [false,true]){const box=document.createElement('div');box.innerHTML=dcPaperArticle(e,d,teacher);document.body.append(box);const h=box.querySelector('.exam-title h1'),g=document.createRange();g.selectNodeContents(h);const t=g.getBoundingClientRect(),b=box.querySelector('.exam-title').getBoundingClientRect(),q=box.querySelector('.dc-paper').getBoundingClientRect();out.push(Math.abs((t.left+t.right)-(b.left+b.right))<3&&Math.abs((b.left+b.right)-(q.left+q.right))<3);box.remove();
  const x=new TextDecoder().decode(await(await dcWordDocument(e,d,teacher)).arrayBuffer());const i=x.indexOf('Prova de SUAS e SUS</w:t>');out.push(i<0?'compactado':/w:jc w:val="center"/.test(x.slice(x.lastIndexOf('<w:p>',i),i)));}return out;});
 assert.deepEqual(r,[true,true,true,true]);
});

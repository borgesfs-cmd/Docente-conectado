import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {buildTask,runTask,SCHEMAS,TASK_MODELS} from '../dc15/ai-tasks.js';
import handler from '../api/ai/generate.js';
const reply=(status,data,headers={})=>({ok:status<400,status,headers:{get:k=>headers[k]},json:async()=>data});
const ok=x=>reply(200,{choices:[{finish_reason:'stop',message:{content:JSON.stringify(x)}}]});
const base={task:'elaborar',payload:{disciplina:'D',tema:'T',formato:'unica',bloom:4,alternativas:5}};
test('servidor: esquemas estritos, instruções de enunciado e distratores e limites de campo',()=>{
 const walk=x=>{if(x?.type==='object'){assert.equal(x.additionalProperties,false);assert.deepEqual(x.required,Object.keys(x.properties));Object.values(x.properties).forEach(walk);}if(x?.type==='array')walk(x.items);};Object.values(SCHEMAS).forEach(walk);
 const t=buildTask(base);assert.match(t.system,/100 a 190 palavras/);assert.match(t.system,/equívoco conceitual real/);assert.match(t.user,/exatamente 5 alternativas/);
 assert.throws(()=>buildTask({task:'chat',payload:{}}),/não permitida/);assert.throws(()=>buildTask({...base,payload:{...base.payload,material:'x'.repeat(4201)}}),/limite/);
 assert.throws(()=>buildTask({task:'plano',payload:{secao:'outra',ementa:'E'}}),/Seção/);
});
test('servidor: revisor nunca é o mesmo modelo do autor',async()=>{
 const seen=[];await runTask({task:'revisar',payload:{disciplina:'D',formato:'unica',questao:'Q',autor:'qwen/qwen3.8-27b'}},'k',async(_u,o)=>{seen.push(JSON.parse(o.body).model);return ok({});});
 assert.notEqual(seen[0],'qwen/qwen3.8-27b');assert(TASK_MODELS.revisor.includes(seen[0]));
});
test('servidor: limite por minuto devolve tempo de espera; sem chave e erro não vazam dados',async()=>{
 await assert.rejects(runTask(base,'k',async()=>reply(429,{error:{message:'limit'}},{'retry-after':'17'})),e=>e.status===429&&e.retryAfter===17);
 await assert.rejects(runTask(base,'k',async()=>reply(429,{error:{message:'Please try again in 1m2.5s'}})),e=>e.retryAfter===63);
 await assert.rejects(runTask(base,''),e=>e.status===503);
 let out;const res={setHeader(){},status(c){out={c};return this;},json(v){out.v=v;}};const old=process.env.GROQ_API_KEY;delete process.env.GROQ_API_KEY;
 await handler({method:'POST',headers:{host:'x.vercel.app',origin:'https://x.vercel.app'},body:base},res);assert.equal(out.c,503);if(old)process.env.GROQ_API_KEY=old;
});
let browser;before(async()=>{browser=await chromium.launch({executablePath:process.env.DC_CHROME||undefined});});after(async()=>{await browser?.close();});
async function start(t,questions=true){
 const ctx=await browser.newContext();t.after(()=>ctx.close());const p=await ctx.newPage();p.setDefaultTimeout(7000);p.on('dialog',d=>d.accept());
 await p.goto(new URL('../dist/index.html',import.meta.url).href);const text=await p.locator('#dcWelcomeBody').innerText();
 const ack=async()=>{if(await p.locator('#dcWelcomeCheck').isVisible()){await p.locator('#dcWelcomeCheck').check();await p.locator('#dcWelcomeModal button:visible').last().click();}};
 const top=await p.evaluate(()=>[...document.querySelectorAll('#dcWelcomeModal, #dcWelcomeModal *')].every(x=>x.scrollTop===0));await ack();let q='';
 if(questions){await p.locator('#tab-questions').click();q=await p.locator('#dcWelcomeBody').innerText();await ack();}return {p,text,q,top};
}
test('abertura dos dois módulos traz a Resolução CNE/CP nº 1/2026',async t=>{
 const {text,q,top}=await start(t);assert(top);
 for(const x of [text,q]){assert.match(x,/Resolução CNE\/CP nº 1, de 11 de novembro de 2026/);assert.match(x,/Informe o uso de IA aos estudantes/);assert.match(x,/não certifica conformidade/);}
 assert.match(q,/não corrige nem dá nota/);assert.match(text,/Revise cada proposta/);
});
test('gabarito é calculado pelo sistema: afirmações, asserções e sorteio equilibrado',async t=>{
 const {p}=await start(t);
 const r=await p.evaluate(()=>{const G=DC15Generate,c=[];for(let m=1;m<15;m++)for(const n of [4,5])for(let k=0;k<n;k++){const T=[0,1,2,3].map(i=>!!(m>>i&1)),x=G.combos(T,n,k);c.push(x.list.length===n&&new Set(x.list).size===n&&x.index===k&&[0,1,2,3].every(i=>x.sets[k].has(i)===T[i]));}
  const a=(i,ii,j)=>G.toRow({enunciado:'E',comando:'C',assercaoI:{texto:'um',verdadeira:i,explicacao:'x'},assercaoII:{texto:'dois',verdadeira:ii,explicacao:'y'},segundaJustificaPrimeira:j},{tipo:'Objetiva',formato:'assercao',tema:'',bloom:4,dificuldade:'Média',alternativas:5},1,'m').gabarito;
  const keys=G.keys(20,4);return {c:c.every(Boolean),a:[a(true,true,true),a(true,true,false),a(true,false,false),a(false,true,false),a(false,false,false)].join(''),bal:[0,1,2,3].map(x=>keys.filter(k=>k===x).length)};});
 assert(r.c);assert.equal(r.a,'ABCDE');assert.deepEqual(r.bal,[5,5,5,5]);
});
test('questão fraca é reescrita e divergência de gabarito é avisada',async t=>{
 const {p}=await start(t);
 const r=await p.evaluate(async()=>{const e=exam();Object.assign(e,{discipline:'D',content:'x'});const W=n=>Array(n).fill('palavra').join(' '),calls=[];
  const run=async(task,pl)=>{calls.push([task,pl.problemas||[]]);if(task==='revisar')return {result:{respostaCorreta:'MAIS_DE_UMA',raciocinio:'duas cabem',alternativasFracas:[],enunciadoSuficiente:true,problemas:[]},model:'r'};
   const good=task==='refinar';return {result:{tema:'',competencia:'c',conteudosNecessarios:'',baseDificuldade:'',enunciado:W(good?120:20),comando:'Qual?',justificativa:'j',alternativas:[0,1,2,3].map(i=>({texto:'o'+i+' '+W(12),correta:!i,erroConceitual:'erro de conceito aqui',explicacao:W(12)}))},model:'a'};};
  const d=await DC15Generate.make(e,{tipo:'Objetiva',formato:'unica',tema:'x',bloom:4,dificuldade:'Média',alternativas:4,posicao:2},1,[],{progress(){},run});return {calls,agree:d.report.agree,words:d.report.words,key:d.row.gabarito};});
 assert.deepEqual(r.calls.map(c=>c[0]),['elaborar','revisar','refinar','revisar','refinar','revisar']);assert(r.calls[2][1].some(x=>/só 20 palavras/.test(x))&&r.calls[2][1].some(x=>/MAIS DE UMA/.test(x)));
 assert.equal(r.agree,false);assert.equal(r.words,120);assert.equal(r.key,'C');
});
test('prova informa o uso de IA aos estudantes e registra a origem para o professor',async t=>{
 const {p}=await start(t);
 const r=await p.evaluate(()=>{const e=exam(),d=dcProof(e);d.sourceMode='bank';e.items=[{...freshItem(),aiProvider:'Groq',aiModel:'modelo-x'},freshItem()];const a=dcPaperArticle(e,d,false),b=dcPaperArticle(e,d,true);d.aiNotice='nao';return {a,b,c:dcPaperArticle(e,d,false)};});
 assert.match(r.a,/A questão 1 foi elaborada com apoio de inteligência artificial/);assert.doesNotMatch(r.a,/modelo-x/);assert.match(r.b,/modelo-x/);assert.match(r.b,/Conferência do professor: pendente/);assert.doesNotMatch(r.c,/inteligência artificial/);
});
test('plano: proposta da IA só entra após aplicar, informa o uso e a ementa quebrada é unida',async t=>{
 const {p}=await start(t,false),f=p.frames()[1];await f.getByRole('button',{name:'+ Criar plano'}).click();
 assert.deepEqual(await f.evaluate(()=>syllabusTopics('Habilidades clínicas. Estrutura do\natendimento psicológico. Elaboração do relatório final de\nestágio.')),['Habilidades clínicas','Estrutura do atendimento psicológico','Elaboração do relatório final de estágio']);
 await p.evaluate(()=>{window.dc15Task=async(_t,pl)=>{window.__pl=pl;return {result:{unidades:[{titulo:'Exame do estado mental',topicos:['Consciência e atenção','Pensamento']}]},model:'m'};};});
 await f.evaluate(()=>{Object.assign(current(),{name:'Psicopatologia',ementa:'Exame do estado\nmental.'});go('conteudo');});
 await f.getByRole('button',{name:'Elaborar esta seção'}).click();await f.getByRole('button',{name:'Revisar e aplicar'}).waitFor();
 assert.equal(await f.evaluate(()=>current().content),'');assert.equal(await p.evaluate(()=>window.__pl.ementa),'Exame do estado mental.');
 await f.getByRole('button',{name:'Revisar e aplicar'}).click();await f.getByRole('button',{name:'Usar este texto'}).click();
 const x=await f.evaluate(()=>[current().content,current().aiText]);assert.match(x[0],/Unidade 1 — Exame do estado mental\n• Consciência/);assert.match(x[1],/elaborado com apoio de inteligência artificial/);
});
test('importação do plano separa campos da mesma linha e aceita texto colado quando o PDF é imagem',async t=>{
 const {p}=await start(t,false),f=p.frameLocator('#planFrame');
 await f.locator('#pdfImportFile').setInputFiles({name:'digitalizado.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 99 99]>>\nendobj\ntrailer\n<</Root 1 0 R>>\n')});
 await f.locator('#planPaste').fill('PLANO DE ENSINO\nSemestre: 2026/2 Curso: PSICOLOGIA\nDisciplina: ABC1234 - DISCIPLINA FICTÍCIA   Turma: A01 Subturma(s): A01 Todas\nProfessor(a): DOCENTE FICTÍCIO\nEMENTA: Primeiro tema. Segundo tema.\n2. Objetivos Gerais\nCompreender. Curso: não separar aqui.');
 await f.getByRole('button',{name:'Conferir o texto colado'}).click();
 const v=await f.locator('body').evaluate(()=>Object.fromEntries(['code','name','teacher','course','semester','classroom','ementa','general'].map(k=>[k,document.getElementById('pdf_'+k)?.value])));
 assert.deepEqual(v,{code:'ABC1234',name:'DISCIPLINA FICTÍCIA',teacher:'DOCENTE FICTÍCIO',course:'PSICOLOGIA',semester:'2026/2',classroom:'A01',ementa:'Primeiro tema. Segundo tema.',general:'Compreender. Curso: não separar aqui.'});
 await f.getByRole('button',{name:'Criar plano com os campos selecionados'}).first().click();
 assert.equal(await f.locator('body').evaluate(()=>current().name),'DISCIPLINA FICTÍCIA');
});
test('autor espera o modelo melhor em limite curto e troca de modelo só em limite longo',async()=>{
 const go=async (after,kind='minute',espera=true)=>{const seen=[];const r=await runTask({...base,espera},'k',async(_u,o)=>{const m=JSON.parse(o.body).model;seen.push(m);return seen.length===1?reply(429,{error:{message:'Rate limit reached on tokens per '+kind}},{'retry-after':after}):ok({});}).then(x=>x.model,e=>e.retryAfter);return [seen.length,r];};
 assert.deepEqual(await go('20'),[1,20]);for(const x of [['3000'],['20','day'],['20','minute',false]])assert.deepEqual(await go(...x),[2,TASK_MODELS.autor[1]]);
});

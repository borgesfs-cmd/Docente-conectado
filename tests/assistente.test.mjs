import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
let browser;before(async()=>{browser=await chromium.launch({executablePath:process.env.DC_CHROME||undefined});});after(async()=>{await browser?.close();});
async function start(t,questions){
 const ctx=await browser.newContext();t.after(()=>ctx.close());const p=await ctx.newPage(),errors=[];await p.setViewportSize({width:1100,height:900});p.setDefaultTimeout(7000);p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));
 await p.goto(new URL('../dist/index.html',import.meta.url).href);
 const ack=async()=>{if(await p.locator('#dcWelcomeCheck').isVisible()){await p.locator('#dcWelcomeCheck').check();await p.locator('#dcWelcomeModal button:visible').last().click();}};await ack();
 if(questions){await p.locator('#tab-questions').click();await ack();}return {p,errors};
}
test('assistente do plano orienta cada etapa, lista pendências e leva à próxima',async t=>{
 const {p,errors}=await start(t,false),f=p.frameLocator('#planFrame'),run=fn=>f.locator('body').evaluate(fn);
 assert.match(await f.locator('.dc15-guide').innerText(),/Por onde começar/);
 await run(()=>{const x=blank();db.plans.push(x);db.current=x.id;persist();go('ementa');});
 assert.match(await f.locator('.dc15-guide').innerText(),/O que fazer agora[\s\S]*Ementa ausente/);
 const ids=await run(()=>sections.map(x=>x[0]).filter(x=>!['home','referencias'].includes(x)).map(x=>{go(x);return [x,document.querySelectorAll('.dc15-guide').length,document.querySelector('.dc15-guide details:last-of-type li')?.textContent.length>20];}));
 assert.equal(ids.length,11);assert(ids.every(x=>x[1]===1&&x[2]));
 await run(()=>go('ementa'));await f.getByLabel('Ementa original do SOL').fill('Primeiro tema. Segundo tema.');await f.getByLabel('Ementa original do SOL').blur();
 const next=f.locator('.dc15-guide-foot button');await next.waitFor();await next.click();assert.equal(await run(()=>tab),'objetivos');
 await f.locator('[data-guide-hide]').click();assert.equal(await f.locator('.dc15-guide h3').count(),0);await run(()=>go('conteudo'));await f.locator('[data-guide-show]').click();assert.equal(await f.locator('.dc15-guide h3').count(),1);
 assert.deepEqual(errors,[]);
});
test('assistente de questões acompanha os seis passos conforme o trabalho avança',async t=>{
 const {p,errors}=await start(t,true),g=p.locator('#dc15QGuide');
 assert.match(await g.innerText(),/PASSO 1 DE 6/i);await g.getByRole('button',{name:'Informar a disciplina'}).click();await p.waitForFunction(()=>document.activeElement?.id==='e_discipline');
 await p.evaluate(()=>{const e=exam();Object.assign(e,{discipline:'D',content:'tema um; tema dois'});persist();render();});
 assert.match(await g.innerText(),/PASSO 2 DE 6/i);await g.getByRole('button',{name:'Já escolhi, continuar'}).click();assert.match(await g.innerText(),/PASSO 3 DE 6/i);
 assert(await p.evaluate(()=>{const m=document.getElementById('qMain').getBoundingClientRect();return [...document.querySelectorAll('.qp-format')].every(x=>x.getBoundingClientRect().right<=m.right+1);}));
 await p.evaluate(()=>{exam().aiQuestions=[{saved:false,row:{enunciado:'E',comando:'C',tipo:'Discursiva',pontos:1},spec:{tipo:'Discursiva'},report:{}}];render();});assert.match(await g.innerText(),/PASSO 4 DE 6/i);
 await p.evaluate(()=>{exam().aiQuestions=[];render();});assert.match(await g.innerText(),/PASSO 3 DE 6/i);await p.evaluate(()=>{exam().aiQuestions=[{saved:false}];document.getElementById('qMain').append(document.createElement('i'));});await p.waitForFunction(()=>/passo 4 de 6/i.test(document.getElementById('dc15QGuide').textContent));
 const s=await p.evaluate(()=>{const e={id:'z',discipline:'D',content:'c',aiQuestions:[{saved:true}],items:[{checks:{}}]};const a=DC15QuestionGuide.state(e);for(const [k] of criteria)e.items[0].checks[k]=true;return [a.done.indexOf(false),a.pending,DC15QuestionGuide.state(e).done.indexOf(false)];});assert.deepEqual(s,[4,1,5]);
 await g.locator('[data-i="4"]').click();assert.equal(await p.evaluate(()=>step),2);
 await g.getByRole('button',{name:'Ocultar'}).click();await g.getByRole('button',{name:'Mostrar o assistente'}).click();assert.deepEqual(errors,[]);
});

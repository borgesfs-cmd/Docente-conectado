import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler,{dc15AIModels,routeGeneration} from '../api/ai/generate.js';

function response(status,body){return{ok:status>=200&&status<300,status,json:async()=>body};}

test('roteador de IA usa apenas a lista fixa de modelos gratuitos',()=>{
 assert.deepEqual(dc15AIModels,[
  'nvidia/nemotron-3.5-lightning-free',
  'recursive/flint-v1.1',
  'reflection/beam-contributor'
 ]);
});

test('roteador troca de modelo após 429 e retorna o modelo que respondeu',async()=>{
 const seen=[];
 const fakeFetch=async(_url,options)=>{
  const body=JSON.parse(options.body);seen.push(body.model);
  if(seen.length===1)return response(429,{error:{message:'quota'}});
  return response(200,{choices:[{message:{content:'Rascunho JSON'}}]});
 };
 const result=await routeGeneration({field:'Questão para avaliação',source:'Conteúdo de teste fictício.'},'server-secret',fakeFetch);
 assert.equal(result.text,'Rascunho JSON');
 assert.equal(result.model,dc15AIModels[1]);
 assert.deepEqual(seen,dc15AIModels.slice(0,2));
});

test('alternativa exclui o modelo anterior e começa por outro modelo gratuito',async()=>{
 const seen=[];const fakeFetch=async(_url,options)=>{const model=JSON.parse(options.body).model;seen.push(model);return response(200,{choices:[{message:{content:'Outra proposta'}}]});};
 const result=await routeGeneration({field:'Metodologia',source:'Plano fictício.',excludeModels:[dc15AIModels[0]]},'server-secret',fakeFetch);
 assert.equal(result.model,dc15AIModels[1]);
 assert.deepEqual(seen,[dc15AIModels[1]]);
});

test('roteador aceita todos os campos do plano que recebem sugestão com IA',async()=>{
 const seen=[];const fakeFetch=async(_url,options)=>{const body=JSON.parse(options.body);seen.push(body);return response(200,{choices:[{message:{content:'Proposta editável.'}}]});};
 for(const field of ['Conteúdo programático','Metodologia','Concepção de avaliação','Apresentação das metodologias ativas','Observação do cronograma','Objetivo geral','Objetivo específico']){
  const result=await routeGeneration({field,source:'Contexto acadêmico fictício.'},'server-secret',fakeFetch);
  assert.equal(result.text,'Proposta editável.');
 }
 assert.equal(seen.length,7);assert.equal(seen.at(-1).max_tokens,560);
});

test('alternativa não repete modelos quando todos já foram tentados',async()=>{
 let calls=0;const fakeFetch=async()=>{calls++;return response(200,{choices:[{message:{content:'Não deveria ser chamada'}}]});};
 await assert.rejects(routeGeneration({field:'Metodologia',source:'Plano fictício.',excludeModels:dc15AIModels},'server-secret',fakeFetch),e=>e.status===409);
 assert.equal(calls,0);
});

test('roteador limita tarefa e tamanho de contexto sem chamar o provedor',async()=>{
 let called=false;const fakeFetch=async()=>{called=true;return response(200,{choices:[]});};
 await assert.rejects(routeGeneration({field:'Campo desconhecido',source:'x'},'server-secret',fakeFetch),/Campo não permitido/);
 await assert.rejects(routeGeneration({field:'Metodologia',source:'x'.repeat(4301)},'server-secret',fakeFetch),/ultrapassa o limite/);
 assert.equal(called,false);
});

test('falha de todos os modelos devolve erro controlado e tenta cada modelo uma vez',async()=>{
 let calls=0;const fakeFetch=async()=>{calls++;return response(503,{error:{message:'offline'}});};
 await assert.rejects(routeGeneration({field:'Metodologia',source:'Plano fictício.'},'server-secret',fakeFetch),e=>e.status===503);
 assert.equal(calls,dc15AIModels.length);
});

test('endpoint conserva diagnóstico limitado do provedor sem expor o prompt',async()=>{
 const fakeFetch=async()=>response(403,{error:{message:'OIDC subject is not authorized for this Gateway.'}});
 await assert.rejects(routeGeneration({field:'Metodologia',source:'FICTITIOUS_PRIVATE_PROMPT'},'short-lived-token',fakeFetch),e=>{
  assert.equal(e.status,503);
  assert.match(e.message,/403/);
  assert.match(e.message,/OIDC subject is not authorized/);
  assert.doesNotMatch(e.message,/FICTITIOUS_PRIVATE_PROMPT|short-lived-token/);
  return true;
 });
});

test('endpoint bloqueia métodos e não roda sem segredo configurado',async()=>{
 const headers={};let status=0,payload;
 const res={setHeader:(k,v)=>headers[k]=v,status(n){status=n;return this;},json(v){payload=v;return this;}};
 const old=process.env.AI_GATEWAY_API_KEY;delete process.env.AI_GATEWAY_API_KEY;
 try{
  await handler({method:'GET',headers:{host:'localhost:3000'}},res);
  assert.equal(status,405);
  status=0;payload=undefined;
  await handler({method:'POST',headers:{host:'localhost:3000'},body:{field:'Metodologia',source:'Teste.'}},res);
  assert.equal(status,503);
  assert.match(payload.error,/ainda não está configurada/);
 }finally{if(old!==undefined)process.env.AI_GATEWAY_API_KEY=old;}
});

test('endpoint usa o token OIDC injetado pela Vercel sem exigir chave persistente',async()=>{
 const headers={};let status=0,payload;let authHeader='';
 const res={setHeader:(k,v)=>headers[k]=v,status(n){status=n;return this;},json(v){payload=v;return this;}};
 const oldKey=process.env.AI_GATEWAY_API_KEY;const oldFetch=globalThis.fetch;
 delete process.env.AI_GATEWAY_API_KEY;
 globalThis.fetch=async(_url,options)=>{authHeader=options.headers.Authorization;return response(200,{choices:[{message:{content:'Rascunho por OIDC'}}]});};
 try{
  await handler({method:'POST',headers:{host:'docente-conectado.vercel.app','x-forwarded-proto':'https','x-vercel-oidc-token':'short-lived-vercel-token'},body:{field:'Questão para avaliação',source:'Situação didática fictícia.'}},res);
  assert.equal(status,200);
  assert.equal(payload.text,'Rascunho por OIDC');
  assert.equal(authHeader,'Bearer short-lived-vercel-token');
 }finally{
  globalThis.fetch=oldFetch;
  if(oldKey!==undefined)process.env.AI_GATEWAY_API_KEY=oldKey;
 }
});

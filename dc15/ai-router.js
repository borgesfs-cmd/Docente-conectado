/* Automatically try the hosted free-model router, then retain the local path. */
(() => {
 'use strict';
 const local=window.dc15RunLocalModel;
 const CONSENT='dc15.ai-cloud-consent.v2';
 const isHosted=()=>location.hostname.endsWith('.vercel.app')||location.hostname==='docente-conectado.vercel.app';
 function consent(){
  try{if(localStorage.getItem(CONSENT)==='yes')return true;}catch{}
  const ok=confirm('A geração automática tentará modelos gratuitos em nuvem. O texto do pedido e os trechos de referência serão enviados ao provedor selecionado; a disponibilidade e as regras de retenção variam. Conforme a Resolução CNE/CP nº 1/2026, não envie dados pessoais de estudantes, casos identificáveis nem obras sem autorização; revise tudo o que for gerado e informe o uso à turma. Autorizar o uso da IA em nuvem neste navegador?');
  if(ok)try{localStorage.setItem(CONSENT,'yes');}catch{}
  return ok;
 }
 async function cloud(field,source,progress,excludeModels=[]){
  const endpoint=window.DC15_AI_ROUTER_URL||'/api/ai/generate';
  progress('Consultando o roteador de modelos gratuitos…');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),48000);
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({field,source:String(source||'').slice(0,field==='Questão para avaliação'?9000:4300),excludeModels}),signal:ctl.signal,cache:'no-store'});
   const payload=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(payload.error||'Serviço de IA em nuvem indisponível.');
   if(!payload.text||typeof payload.text!=='string')throw Error('O serviço não retornou uma resposta válida.');
   window.dc15LastAIModel=String(payload.model||'modelo gratuito');
   window.dc15LastAIProvider=String(payload.provider||'provedor em nuvem');
   const providerLabel=window.dc15LastAIProvider==='groq'?'Groq':window.dc15LastAIProvider==='vercel-ai-gateway'?'Vercel AI Gateway':window.dc15LastAIProvider;
   progress('Resposta recebida de '+providerLabel+' · '+window.dc15LastAIModel+'. Revise antes de usar.');
   return payload.text.slice(0,6000);
  }finally{clearTimeout(timer);}
 }
 /* Tarefas em etapas (questões e plano). Espera sozinho quando o limite por minuto é atingido. */
 const sleep=(ms,signal)=>new Promise((ok,no)=>{const t=setTimeout(ok,ms);signal?.addEventListener('abort',()=>{clearTimeout(t);no(Error('Geração interrompida.'));},{once:true});});
 window.dc15TaskAvailable=()=>isHosted()||!!window.DC15_AI_ROUTER_URL;
 window.dc15Task=async(task,payload,{progress=()=>{},signal}={})=>{
  if(!window.dc15TaskAvailable())throw Error('A IA do sistema funciona somente no endereço docente-conectado.vercel.app. Aqui, use a opção de copiar o pedido.');
  if(!consent())throw Error('A geração por IA não foi autorizada neste navegador.');
  for(let tries=0;;tries++){
   if(signal?.aborted)throw Error('Geração interrompida.');
   let response,data={};
   try{response=await fetch(window.DC15_AI_ROUTER_URL||'/api/ai/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task,payload,espera:tries<2}),signal,cache:'no-store'});data=await response.json().catch(()=>({}));}
   catch(e){if(signal?.aborted)throw Error('Geração interrompida.');if(tries>=2)throw Error('Sem conexão com o serviço de IA.');await sleep(3000,signal);continue;}
   if(response.ok&&data.result){window.dc15LastAIModel=data.model;window.dc15LastAIProvider='groq';return data;}
   if(response.status===429){
    const wait=Math.max(3,Number(data.retryAfter)||30);
    if(wait>180)throw Object.assign(Error('O limite gratuito de hoje da IA do sistema acabou. Ele é compartilhado entre os professores. Use a sua própria IA ou tente mais tarde.'),{limit:true});
    if(tries>=7)throw Object.assign(Error('A IA do sistema está muito ocupada agora. Tente em alguns minutos.'),{limit:true});
    for(let s=Math.ceil(wait);s>0;s--){progress('Aguardando o limite gratuito por minuto: '+s+' s');await sleep(1000,signal);}
    continue;
   }
   if([502,504].includes(response.status)&&tries<2){await sleep(2000,signal);continue;}
   throw Error(data.error||'O serviço de IA está indisponível.');
  }
 };
 window.dc15RunLocalModel=async(field,source,progress=()=>{},options={})=>{
  const excludeModels=Array.isArray(options?.excludeModels)?options.excludeModels:[];
  let cloudFailure='';
  if(isHosted()&&consent()){
   try{return await cloud(field,source,progress,excludeModels);}
   catch(error){cloudFailure=String(error?.message||'serviço indisponível').slice(0,180);progress('A nuvem gratuita não respondeu: '+cloudFailure);}
  }
  if(excludeModels.includes('webllm-local'))throw Error('Não há outro modelo disponível nesta implantação. Use o prompt externo ou tente quando o roteador em nuvem estiver disponível.');
  const localPrompt=(cloudFailure?'A geração em nuvem falhou: '+cloudFailure+'\n\n':'')+'Usar IA local? O navegador poderá baixar um modelo grande e executá-lo neste dispositivo. O texto não será enviado ao serviço de nuvem.';
  if(!confirm(localPrompt))throw Error(cloudFailure?'A nuvem está indisponível: '+cloudFailure+'. Geração cancelada. O prompt externo continua disponível.':'Geração cancelada. O prompt externo continua disponível.');
  if(typeof local!=='function')throw Error('IA local não disponível nesta versão. Use o prompt externo.');
  const result=await local(field,source,progress);window.dc15LastAIProvider='IA local no navegador';window.dc15LastAIModel='webllm-local';return result;
 };
 if(window.DC_TEST)Object.assign(window.DC_TEST,{dc15AIModels:['nvidia/nemotron-3.5-lightning-free','recursive/flint-v1.1','reflection/beam-contributor'],dc15AIHosted:isHosted});
})();

/* Automatically try the hosted free-model router, then retain the local path. */
(() => {
 'use strict';
 const local=window.dc15RunLocalModel;
 const CONSENT='dc15.ai-cloud-consent.v1';
 const isHosted=()=>location.hostname.endsWith('.vercel.app')||location.hostname==='docente-conectado.vercel.app';
 function consent(){
  try{if(localStorage.getItem(CONSENT)==='yes')return true;}catch{}
  const ok=confirm('A geração automática tentará modelos gratuitos em nuvem. O texto do pedido e os trechos de referência serão enviados ao provedor selecionado; a disponibilidade e as regras de retenção variam. Não envie dados pessoais nem conteúdo de prova sigiloso. Autorizar o uso da IA em nuvem neste navegador?');
  if(ok)try{localStorage.setItem(CONSENT,'yes');}catch{}
  return ok;
 }
 async function cloud(field,source,progress,excludeModels=[]){
  const endpoint=window.DC15_AI_ROUTER_URL||'/api/ai/generate';
  progress('Consultando o roteador de modelos gratuitos…');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),48000);
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({field,source:String(source||'').slice(0,4300),excludeModels}),signal:ctl.signal,cache:'no-store'});
   const payload=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(payload.error||'Serviço de IA em nuvem indisponível.');
   if(!payload.text||typeof payload.text!=='string')throw Error('O serviço não retornou uma resposta válida.');
   window.dc15LastAIModel=String(payload.model||'modelo gratuito');
   window.dc15LastAIProvider=String(payload.provider||'provedor em nuvem');
   const providerLabel=window.dc15LastAIProvider==='groq'?'Groq':window.dc15LastAIProvider==='mistral'?'Mistral AI':window.dc15LastAIProvider==='vercel-ai-gateway'?'Vercel AI Gateway':window.dc15LastAIProvider;
   progress('Resposta recebida de '+providerLabel+' · '+window.dc15LastAIModel+'. Revise antes de usar.');
   return payload.text.slice(0,6000);
  }finally{clearTimeout(timer);}
 }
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

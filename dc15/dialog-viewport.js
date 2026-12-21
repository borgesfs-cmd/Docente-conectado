'use strict';
(() => {
 const iframe=document.getElementById('planFrame'), panel=document.getElementById('plans');
 if(!iframe||!panel)return;
 let lock=null;
 const style=document.createElement('style');style.textContent=`
 #planFrame.dc15-dialog-fills-screen{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;min-height:0!important;max-height:100dvh!important;z-index:1000!important;margin:0!important}
 html.dc15-plan-modal-open{overflow:hidden!important}
 #dcModal[open],#dcWelcomeModal[open],#dcGuidanceModal[open]{max-height:calc(100dvh - 22px)!important}
 `;document.head.append(style);
 function unlock(){
  if(!lock)return;
  const {x,y,height}=lock;lock=null;
  iframe.classList.remove('dc15-dialog-fills-screen');document.documentElement.classList.remove('dc15-plan-modal-open');
  panel.style.minHeight=height;
  window.scrollTo({left:x,top:y,behavior:'instant'});
 }
 window.dc15SyncPlanDialog=function(caller,open){
  if(caller!==iframe.contentWindow)return;
  if(!open||panel.hidden){unlock();return;}
  if(lock)return;
  lock={x:scrollX,y:scrollY,height:panel.style.minHeight};
  panel.style.minHeight=Math.ceil(iframe.getBoundingClientRect().height)+'px';
  document.documentElement.classList.add('dc15-plan-modal-open');
  iframe.classList.add('dc15-dialog-fills-screen');
 };
 new MutationObserver(()=>{if(panel.hidden)unlock();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
 iframe.addEventListener('load',()=>{try{window.dc15SyncPlanDialog(iframe.contentWindow,!!iframe.contentDocument.querySelector('dialog[open]'));}catch{unlock();}});
})();

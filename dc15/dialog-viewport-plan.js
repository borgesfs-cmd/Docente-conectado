'use strict';
(() => {
 const style=document.createElement('style');style.textContent=`
 #modal[open]{display:flex;flex-direction:column;margin:auto;max-height:calc(100dvh - 22px)!important;overflow:hidden;max-width:min(1100px,calc(100vw - 18px));width:95vw}
 #modal>.modalhead{flex:none;min-height:0;gap:10px;padding:clamp(9px,2vw,17px);position:relative;top:auto}
 #modal>.modalhead h3{margin:0;min-width:0;overflow-wrap:anywhere}
 #modal>.modalhead button{flex:none}
 #modal>.modalbody{flex:1 1 auto;min-height:0;max-height:none!important;overflow:auto;overscroll-behavior:contain;scroll-padding:12px;padding:clamp(11px,2.2vw,22px)}
 `;document.head.append(style);
 const modal=document.getElementById('modal');
 if(!modal)return;
 const check=()=>{try{window.parent.dc15SyncPlanDialog?.(window,modal.open);}catch{}};
 new MutationObserver(check).observe(modal,{attributes:true,attributeFilter:['open']});
 modal.addEventListener('close',check);
 check();
})();

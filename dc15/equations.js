/* Equações do Word (OMML): viram uma árvore simples, da qual saem o texto linear,
   o desenho na tela (MathML) e a equação editável no Word final. */
(() => {
 'use strict';
 const kids=(n,name)=>n?[...n.children].filter(x=>x.localName===name):[],kid=(n,name)=>kids(n,name)[0];
 const val=n=>n?[...n.attributes].find(a=>a.localName==='val')?.value:undefined;
 const list=n=>n?[...n.children].flatMap(read):[];
 const off=n=>!!n&&!/^(?:0|off|false)$/i.test(val(n)??'1');
 function read(n){
  const k=n.localName,p=kid(n,k+'Pr'),e=()=>list(kid(n,'e'));
  if(/Pr$/.test(k)||['del','moveFrom'].includes(k))return [];
  if(k==='r'){const t=[...n.children].filter(x=>x.localName==='t').map(x=>x.textContent).join('');return t?[{k:'r',t:t.replace(/[\t\r\n]+/g,' '),p:val(kid(kid(n,'rPr'),'sty'))==='p'||!!kid(kid(n,'rPr'),'nor')?1:0}]:[];}
  if(k==='f')return [{k:'f',a:[list(kid(n,'num')),list(kid(n,'den'))],n:val(kid(p,'type'))==='noBar'?1:0}];
  if(k==='sSup')return [{k:'sup',a:[e(),list(kid(n,'sup'))]}];
  if(k==='sSub')return [{k:'sub',a:[e(),list(kid(n,'sub'))]}];
  if(k==='sSubSup')return [{k:'ss',a:[e(),list(kid(n,'sub')),list(kid(n,'sup'))]}];
  if(k==='sPre')return [{k:'ss',a:[[],list(kid(n,'sub')),list(kid(n,'sup'))]},...e()];
  if(k==='rad')return [{k:'rad',a:[off(kid(p,'degHide'))?[]:list(kid(n,'deg')),e()]}];
  if(k==='d')return [{k:'d',b:val(kid(p,'begChr'))??'(',f:val(kid(p,'endChr'))??')',s:val(kid(p,'sepChr'))??'|',a:kids(n,'e').map(list)}];
  if(k==='nary')return [{k:'nary',c:val(kid(p,'chr'))||'∫',u:val(kid(p,'limLoc'))==='undOvr'?1:0,a:[list(kid(n,'sub')),list(kid(n,'sup')),e()]}];
  if(k==='func')return [{k:'func',a:[list(kid(n,'fName')),e()]}];
  if(k==='limLow'||k==='limUpp')return [{k:k==='limLow'?'low':'upp',a:[e(),list(kid(n,'lim'))]}];
  if(k==='acc'||k==='groupChr')return [{k:'acc',c:val(kid(p,'chr'))||(k==='acc'?'\u0302':'⏟'),u:k==='groupChr'&&val(kid(p,'pos'))!=='top'?1:0,a:[e()]}];
  if(k==='bar')return [{k:'acc',c:'¯',u:val(kid(p,'pos'))==='top'?0:1,a:[e()]}];
  if(k==='m')return [{k:'m',a:kids(n,'mr').map(r=>kids(r,'e').map(list))}];
  if(k==='eqArr')return [{k:'m',e:1,a:kids(n,'e').map(x=>[list(x)])}];
  return list(n);
 }
 const parse=n=>list(n);
 const L=xs=>(xs||[]).map(one).join('');
 const wrap=t=>[...t].length<=1||/^\d+(?:[.,]\d+)?$/.test(t)?t:'('+t+')';
 function one(x){
  const a=x.a||[];
  switch(x.k){
   case'r':return x.t;case'f':return wrap(L(a[0]))+'/'+wrap(L(a[1]));
   case'sup':return L(a[0])+'^'+wrap(L(a[1]));case'sub':return L(a[0])+'_'+wrap(L(a[1]));case'ss':return L(a[0])+'_'+wrap(L(a[1]))+'^'+wrap(L(a[2]));
   case'rad':return (L(a[0])?'raiz['+L(a[0])+']':'√')+'('+L(a[1])+')';case'd':return x.b+a.map(L).join(x.s)+x.f;
   case'nary':return x.c+(L(a[0])?'_'+wrap(L(a[0])):'')+(L(a[1])?'^'+wrap(L(a[1])):'')+' '+L(a[2]);case'func':return L(a[0])+' '+L(a[1]);
   case'low':case'upp':return L(a[0])+'['+L(a[1])+']';case'acc':return L(a[0])+(/[\u0300-\u036f\u20d0-\u20ff]/.test(x.c)?x.c:/[¯‾―]/.test(x.c)?'\u0304':({'^':'\u0302','~':'\u0303','→':'\u20d7'})[x.c]||'');
   case'm':return a.map(r=>r.map(L).join(x.e?'':', ')).join('; ');default:return L(a.flat(9));
  }
 }
 const linear=t=>L(t).replace(/\s+/g,' ').trim();
 /* Só entram na página textos escapados e marcas criadas aqui. */
 const x_=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const M=xs=>{const h=(Array.isArray(xs)?xs:[]).map(mml).join('');return '<mrow>'+h+'</mrow>';};
 const tokens=(t,plain)=>(String(t).match(/\d+(?:[.,]\d+)*|\p{L}+|\s+|[^\s\p{L}\d]/gu)||[]).map(s=>/^\d/.test(s)?'<mn>'+x_(s)+'</mn>':/^\p{L}/u.test(s)?(plain||s.length>3?'<mi mathvariant="normal">'+x_(s)+'</mi>':[...s].map(c=>'<mi>'+x_(c)+'</mi>').join('')):/^\s/.test(s)?'<mspace width="0.25em"/>':'<mo>'+x_(s)+'</mo>').join('');
 const MARKS={'\u0302':'^','\u0303':'~','\u0304':'¯','\u0305':'¯','\u20d7':'→','\u0307':'˙','\u0308':'¨'};
 function mml(x){
  const a=Array.isArray(x?.a)?x.a:[];
  switch(x?.k){
   case'r':return tokens(x.t,x.p);case'f':return '<mfrac'+(x.n?' linethickness="0"':'')+'>'+M(a[0])+M(a[1])+'</mfrac>';
   case'sup':return '<msup>'+M(a[0])+M(a[1])+'</msup>';case'sub':return '<msub>'+M(a[0])+M(a[1])+'</msub>';case'ss':return '<msubsup>'+M(a[0])+M(a[1])+M(a[2])+'</msubsup>';
   case'rad':return a[0]?.length?'<mroot>'+M(a[1])+M(a[0])+'</mroot>':'<msqrt>'+M(a[1])+'</msqrt>';
   case'd':return '<mrow>'+(x.b?'<mo stretchy="true">'+x_(x.b)+'</mo>':'')+a.map(M).join('<mo>'+x_(x.s)+'</mo>')+(x.f?'<mo stretchy="true">'+x_(x.f)+'</mo>':'')+'</mrow>';
   case'nary':{const o='<mo largeop="true">'+x_(x.c)+'</mo>',lo=a[0]?.length,up=a[1]?.length,t=x.u?['munderover','munder','mover']:['msubsup','msub','msup'];return (lo&&up?'<'+t[0]+'>'+o+M(a[0])+M(a[1])+'</'+t[0]+'>':lo?'<'+t[1]+'>'+o+M(a[0])+'</'+t[1]+'>':up?'<'+t[2]+'>'+o+M(a[1])+'</'+t[2]+'>':o)+M(a[2]);}
   case'func':return M(a[0])+'<mspace width="0.17em"/>'+M(a[1]);case'low':return '<munder>'+M(a[0])+M(a[1])+'</munder>';case'upp':return '<mover>'+M(a[0])+M(a[1])+'</mover>';
   case'acc':return x.u?'<munder accentunder="true">'+M(a[0])+'<mo stretchy="true">'+x_(MARKS[x.c]||x.c)+'</mo></munder>':'<mover accent="true">'+M(a[0])+'<mo'+(x.c==='¯'?' stretchy="true"':'')+'>'+x_(MARKS[x.c]||x.c)+'</mo></mover>';
   case'm':return '<mtable'+(x.e?' columnalign="left"':'')+'>'+a.map(r=>'<mtr>'+(Array.isArray(r)?r:[]).map(c=>'<mtd>'+M(c)+'</mtd>').join('')+'</mtr>').join('')+'</mtable>';default:return '';
  }
 }
 const html=(t,big)=>'<math class="exam-math"'+(big?' displaystyle="true"':'')+' data-t="'+x_(linear(t))+'" data-m="'+x_(JSON.stringify(t))+'">'+M(t)+'</math>';
 const O=xs=>(Array.isArray(xs)?xs:[]).map(omml).join(''),el=(n,v)=>'<m:'+n+'>'+v+'</m:'+n+'>',ch=(n,v)=>'<m:'+n+' m:val="'+x_(v)+'"/>';
 function omml(x){
  const a=Array.isArray(x?.a)?x.a:[],E=v=>el('e',O(v));
  switch(x?.k){
   case'r':return '<m:r>'+(x.p?'<m:rPr>'+ch('sty','p')+'</m:rPr>':'')+'<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">'+x_(x.t)+'</m:t></m:r>';
   case'f':return el('f',(x.n?el('fPr',ch('type','noBar')):'')+el('num',O(a[0]))+el('den',O(a[1])));case'sup':return el('sSup',E(a[0])+el('sup',O(a[1])));case'sub':return el('sSub',E(a[0])+el('sub',O(a[1])));
   case'ss':return el('sSubSup',E(a[0])+el('sub',O(a[1]))+el('sup',O(a[2])));case'rad':return el('rad',(a[0]?.length?'':el('radPr',ch('degHide','1')))+el('deg',O(a[0]))+E(a[1]));
   case'd':return el('d',el('dPr',ch('begChr',x.b)+ch('sepChr',x.s)+ch('endChr',x.f))+a.map(E).join(''));
   case'nary':return el('nary',el('naryPr',ch('chr',x.c)+ch('limLoc',x.u?'undOvr':'subSup')+(a[0]?.length?'':ch('subHide','1'))+(a[1]?.length?'':ch('supHide','1')))+el('sub',O(a[0]))+el('sup',O(a[1]))+E(a[2]));
   case'func':return el('func',el('fName',O(a[0]))+E(a[1]));case'low':return el('limLow',E(a[0])+el('lim',O(a[1])));case'upp':return el('limUpp',E(a[0])+el('lim',O(a[1])));
   case'acc':return x.c==='¯'?el('bar',el('barPr',ch('pos',x.u?'bot':'top'))+E(a[0])):x.u||!/[\u0300-\u036f\u20d0-\u20ff‾^~→]/.test(x.c)?el('groupChr',el('groupChrPr',ch('chr',x.c)+ch('pos',x.u?'bot':'top'))+E(a[0])):el('acc',el('accPr',ch('chr',x.c))+E(a[0]));
   case'm':return x.e?el('eqArr',a.map(r=>E(r[0])).join('')):el('m',a.map(r=>el('mr',r.map(E).join(''))).join(''));default:return '';
  }
 }
 const NS=' xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"';
 const word=(t,big)=>big?'<m:oMathPara'+NS+'><m:oMath>'+O(t)+'</m:oMath></m:oMathPara>':'<m:oMath'+NS+'>'+O(t)+'</m:oMath>';
 window.DC15Math=Object.freeze({parse,linear,html,word});
})();

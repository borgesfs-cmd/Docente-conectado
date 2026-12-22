/* Prova pronta do professor: o sistema só diagrama. Aqui se confere que nenhuma palavra
   mudou e se registra como a prova foi elaborada. */
(() => {
 'use strict';
 const norm=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
 const slot=/^\s*\[((?:FIGURA|TABELA) \d+)\]\s*$/;
 const POINT='(?:ponto\\(s\\)|pontos?|pts?\\.?)',VALUE=new RegExp('[\\[(]?\\s*(?:valor\\s*:?\\s*)?\\d+(?:[,.]\\d+)?\\s*'+POINT+'\\s*[\\])]?|[\\[(]\\s*(?:valor\\s*:?\\s*)?\\d{1,3}[,.]\\d{1,2}\\s*[\\])]|\\bvalor\\s*:\\s*\\d+(?:[,.]\\d+)?','giu');
 const HEAD=/^\s*(?:quest(?:ão|ao)\s*(?:discursiva)?\s*(?:n[º°.o]\s*)?|quest\.?\s+)?\d{1,3}\s*[\s.·:–—)\-]*(?:\(discursiva\)|discursiva\b)?\s*[:–—-]*/iu;
 /* Linhas do texto conferido que não aparecem na prova diagramada. */
 function missing(e,p,teacher=true){
  const box=document.createElement('div');box.innerHTML=dcProText(e,p,teacher);for(const m of box.querySelectorAll('math'))m.replaceWith(m.getAttribute('data-t')||'');const all=norm(box.textContent),plain=norm([...box.querySelectorAll('.paper-copy,.exam-alts li')].map(x=>x.textContent).join(' '));
  return String(p.body||'').split('\n').filter(l=>{
   if(!norm(l)||slot.test(l))return false;if(all.includes(norm(l)))return false;
   const rest=norm(l.replace(HEAD,'').replace(VALUE,' ')),bare=norm(l.replace(VALUE,' '));return !(plain.includes(rest)||all.includes(bare));
  });
 }
 function lost(e,p){const have=dcAssetsFor.length?dcAssets(e).filter(a=>a.scope==='text').map(a=>a.ref):[];return String(p.body||'').split('\n').map(l=>l.match(slot)?.[1]).filter(r=>r&&!have.includes(r));}
 const hash=t=>{let h=5381;const x=norm(String(t||'').split('\n').filter(l=>!slot.test(l)).join('\n'));for(let i=0;i<x.length;i++)h=(h*33^x.charCodeAt(i))>>>0;return x.length+'-'+h;};
 function status(e,p){
  const out=missing(e,p),gone=lost(e,p),words=(String(p.body||'').match(/[\p{L}\p{N}]+/gu)||[]).length;
  return {ok:!out.length&&!gone.length,missing:out,lost:gone,words,imported:!!p.sourceHash,same:!!p.sourceHash&&p.sourceHash===hash(p.body)};
 }
 function panel(e,p){
  const s=status(e,p);
  const main=s.ok?'<strong>Texto preservado.</strong> As '+s.words.toLocaleString('pt-BR')+' palavras do texto da prova estão na versão diagramada. O sistema não reescreve questões.':'<strong>Confira antes de usar.</strong> '+(s.missing.length?'Estas linhas não foram encontradas na prova diagramada:<ul>'+s.missing.slice(0,8).map(l=>'<li>'+esc(l.slice(0,220))+'</li>').join('')+'</ul>':'')+(s.lost.length?'Falta reinserir: '+esc(s.lost.join(', ').toLowerCase())+'.':'');
  const from=!s.imported?'':s.same?' O texto é igual ao do arquivo importado.':' O texto foi editado depois da importação, por você.';
  return '<div class="dc15-integrity '+(s.ok?'ok':'bad')+'" role="status">'+main+from+'</div>';
 }
 const origin=p=>p.sourceMode==='text'?p.aiNotice:'';
 const pick=p=>'<fieldset class="dc15-origin"><legend>Como esta prova foi elaborada?</legend><p>A resposta aparece como nota no fim da prova.</p>'+[['professor','Elaborei sem uso de IA'],['sim','Usei IA como apoio e revisei'],['nao','Não informar na prova']].map(([v,t])=>'<label class="check"><input type="radio" name="dc15Origin" value="'+v+'"'+(origin(p)===v?' checked':'')+'> '+t+'</label>').join('')+'</fieldset>';
 const issuesBefore=dcPaperIssues;
 dcPaperIssues=function(e,p,teacher=false){
  const out=issuesBefore(e,p,teacher);
  if(p.sourceMode==='text'&&!teacher&&String(p.body||'').trim()){if(p.aiNotice==='auto')out.push('informe como a prova foi elaborada (com ou sem IA)');const g=lost(e,p);if(g.length)out.push('falta reinserir '+g.join(', ').toLowerCase());}
  return out;
 };
 const previewBefore=dcProofPreview;
 dcProofPreview=function(teacher){
  previewBefore(teacher);const e=exam(),p=dcProof(e);if(p.sourceMode!=='text'||!String(p.body||'').trim())return;
  const bar=$('dcModalBody').querySelector(':scope > .actions');bar?.insertAdjacentHTML('afterend',panel(e,p)+(teacher?'':pick(p)));
  const top=()=>{const m=$('dcModal');m.scrollTop=0;$('dcModalBody').scrollTop=0;};top();requestAnimationFrame(top);
 };
 document.addEventListener('change',ev=>{
  if(ev.target?.name!=='dc15Origin')return;const p=dcProof();p.aiNotice=ev.target.value;persist();dcProofPreview(false);document.querySelector('[name=dc15Origin]:checked')?.focus();
 });
 const css=document.createElement('style');css.textContent='.modalhead{z-index:5}.dc15-integrity{margin:12px 0;padding:11px 14px;border-radius:12px;border:1px solid #9bcdb0;background:#effaf3;color:#143d27}.dc15-integrity.bad{border-color:#d9a05b;background:#fff7ea;color:#4a2c05}.dc15-integrity ul{margin:6px 0 0;padding-left:20px}.dc15-origin{margin:12px 0;padding:10px 14px;border:1px solid #bdcfe0;border-radius:12px;background:#f7fafd}.dc15-origin legend{font-weight:700;padding:0 6px}.dc15-origin p{margin:0 0 6px;font-size:.9rem}.dc15-origin label{margin-right:16px}@media print{.dc15-integrity,.dc15-origin{display:none!important}}';document.head.append(css);
 window.DC15Integrity=Object.freeze({missing,status,hash,lost});
 if(window.DC_TEST)Object.assign(window.DC_TEST,{dcPaperIssues,dcProofPreview});
})();

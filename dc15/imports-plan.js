/* Plano de Ensino v15 – reuses its existing review and new-draft flow for Word. */
(() => {
 const pick=document.createElement('input');pick.type='file';pick.hidden=true;pick.id='dc15PlanWord';
 pick.accept='.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';document.body.append(pick);
 const wordBtn='<button type="button" id="dc15PlanWordOpen">Importar plano em Word (.docx)</button>';
 const baseHome=views.home, baseId=views.id;
 views.home=function(){return baseHome.apply(this,arguments).replace(/(<button[^>]*onclick="startPDFImport\(\)"[^>]*>[^<]*<\/button>)/, '$1'+wordBtn);};
 views.id=function(){return baseId.apply(this,arguments).replace(/(<button[^>]*onclick="startPDFImport\(\)"[^>]*>[^<]*<\/button>)/, '$1'+wordBtn);};
 const style=document.createElement('style');style.textContent='.dc15-import-plan-preview textarea{min-height:6.5rem!important;max-height:40vh} .dc15-import-plan-actions{margin:0 0 10px}';document.head.append(style);
 function normalizeImportedSpecific(text){
  const lines=String(text||'').replace(/\r/g,'').split('\n').map(line=>line.trim()).filter(Boolean);
  if(!lines.length)return '';
  const marker=/^(?:\(?\d{1,2}[.)]\s+|[•▪◦‣–—-]\s+)/;
  const goals=[];
  for(const line of lines){
   if(marker.test(line))goals.push(line.replace(marker,'').trim());
   else if(goals.length)goals[goals.length-1]+=' '+line;
   else goals.push(line);
  }
  // PDF extraction often inserts a newline for each visual line. Keep a single
  // objective as one paragraph unless the source explicitly marks list items.
  return goals.length>1?goals.join('\n'):goals.join(' ').replace(/\s+/g,' ').trim();
 }
 window.DC15NormalizeImportedSpecific=normalizeImportedSpecific;
 const oldReview=reviewPDF;
 reviewPDF=function(){
  oldReview.apply(this,arguments);
  const panel=document.getElementById('modalBody');
  if(panel?.querySelector('[onclick="applyPDFImport()"]')){
   const preview=document.createElement('div');preview.className='dc15-import-plan-preview';
   const main=panel.querySelector('[onclick="applyPDFImport()"]').parentElement;
   const top=main.cloneNode(true);top.classList.add('dc15-import-plan-actions');panel.prepend(top);
   while(top.nextSibling)preview.append(top.nextSibling);
   panel.append(preview);
  }
  if(pdfDraft?.format==='docx'){
   const header=document.getElementById('modalTitle');if(header)header.textContent='Confira as informações do Word';
   const extracted=document.querySelector('[aria-label="Texto completo do PDF"]');if(extracted)extracted.setAttribute('aria-label','Texto completo do Word');
  }
 };
 document.addEventListener('click',e=>{if(e.target.closest?.('#dc15PlanWordOpen')&&!pdfBusy)pick.click();});
 pick.addEventListener('change',async()=>{
  const file=pick.files?.[0];pick.value='';if(!file||pdfBusy)return;
  pdfBusy=true;pdfDraft=null;
  try{
   const api=window.parent.DC15DocImport;
   if(!api)throw new Error('O leitor do Word não está disponível neste arquivo.');
   openModal('Lendo o plano em Word','<p role="status" id="dc15WordWait">Lendo o texto neste navegador…</p>');
   const text=await api.docx(file,120000);
   if(!document.getElementById('dc15WordWait')?.closest('dialog')?.open)return;
   const values=parsePlanText(text);if(values.specific)values.specific=normalizeImportedSpecific(values.specific);
   pdfDraft={name:file.name,format:'docx',text,values};reviewPDF();
  }catch(err){if(document.getElementById('dc15WordWait')?.closest('dialog')?.open||!document.getElementById('dc15WordWait'))openModal('Não foi possível importar', `<div class="notice warn">${esc(err.message||'Não foi possível ler o Word.')}</div><button type="button" id="dc15PlanWordOpen">Selecionar outro DOCX</button>`);}
  finally{pdfBusy=false;}
 });
 render();
})();

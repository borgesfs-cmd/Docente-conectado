/* Final proofreading stays in the authoring tool, not in the student's document. */
(() => {
 let selectedTeacher=false, returning=false, proofItem=null;
 Object.assign(dcProofDefaults,{academicTerm:''});
 function dc15NormalizeTerm(value){const m=String(value||'').trim().match(/^(20\d{2}|\d{2})\s*[/.-]?\s*([12])$/);return m?(m[1].length===2?'20'+m[1]:m[1])+'/'+m[2]:'';}
 window.dc15FormatAcademicTerm=function(value){const v=dc15NormalizeTerm(value);return v?v+' — '+(v.endsWith('/1')?'1º semestre':'2º semestre'):'';};
 function inferredSemester(date){
  const m=String(date||'').trim().match(/^(20\d{2})-(\d{2})-(\d{2})$/);if(!m)return '';
  const d=new Date(Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3])));
  if(d.toISOString().slice(0,10)!==date)return '';
  const n=Number(m[2]);return n>=2&&n<=6?m[1]+'/1':n>=8&&n<=12?m[1]+'/2':'';
 }
 function periodOptions(){
  const field=$('paper_academicTerm');if(!field)return;
  const p=dcProof(),value=dc15NormalizeTerm(p.academicTerm),date=$('paper_date')?.value;
  const now=new Date(),defaultYear=String(now.getFullYear()+(now.getMonth()>=10?1:0));
  const year=/^20\d{2}-/.test(date||'')?date.slice(0,4):(value?.slice(0,4)||defaultYear);
  const years=[...new Set([year,...(value?[value.slice(0,4)]:[])])];
  field.replaceChildren(new Option('Selecione o semestre letivo',''));
  for(const yr of years){field.add(new Option(yr+'/1 — 1º semestre (fevereiro a junho)',yr+'/1'));field.add(new Option(yr+'/2 — 2º semestre (agosto a dezembro)',yr+'/2'));}
  field.value=value;
 }
 function periodNote(){
  const where=$('dc15TermHint'),field=$('paper_academicTerm'),date=$('paper_date')?.value;if(!where||!field)return;
  const expected=inferredSemester(date),selected=dc15NormalizeTerm(field.value);
  where.textContent=!date?'A lista usa o ano da data da avaliação. Ex.: 20271 e 271 significam 2027/1; 20272 e 272 significam 2027/2.':!expected?'A data não está no primeiro nem no segundo semestre letivo. Confira a data.':!selected?'Pela data, o semestre seria '+expected+'. Confirme no campo.':selected===expected?'A data está no semestre informado.':'A data corresponde a '+expected+' e não ao semestre informado.';
 }
 const priorAnswer=dcAnswerSection;
 dcAnswerSection=function(text){
  const value=String(text||'');
  return priorAnswer(value)||/^\s*(?:(?:questão|questao)\s+\d+\s*[-–—.):]\s*)?(?:resposta|gabarito)\s*[:–-]\s*\(?[A-E]\)?(?:[.)\s]*$|\s*[-–—]\s*\S)/im.test(value);
 };
 const originalAssetsFor=dcAssetsFor;
 dcAssetsFor=function(e,n){
  const p=dcProof(e), mode=p.sourceMode;
  return dcAssets(e).filter(a=>a.scope===mode&&(mode==='bank'?a.itemId===e.items[n-1]?.id:a.q===n));
 };
 const originalAssetList=dcProAssetList;
 dcProAssetList=function(){
  const xs=dcAssets(), e=exam(),p=dcProof(e);
  if(!xs.length)return originalAssetList();
  const original=originalAssetList();
  return original.replace(/<li><strong>Questão \d+<\/strong>/g,(_m,offset)=>{
   const index=(original.slice(0,offset).match(/<li><strong>Questão /g)||[]).length,a=xs[index];
   if(!a?.scope)return '<li><strong>Vínculo antigo — reinsira este material</strong>';
   const n=a.scope==='bank'?e.items.findIndex(q=>q.id===a.itemId)+1:a.q;
   if(n<1)return '<li><strong>Questão removida — reinsira ou remova</strong>';
   return '<li><strong>Questão '+n+' · '+(a.scope==='bank'?'banco':'prova em texto')+(a.scope!==p.sourceMode?' (em outro modo)':'')+'</strong>';
  });
 };
 const priorIssues=dcPaperIssues;
 dcPaperIssues=function(e,p,teacher=false){
  const issues=priorIssues(e,p,teacher);
  const term=dc15NormalizeTerm(p.academicTerm);
  if(!/^20\d{2}\/[12]$/.test(term))issues.push('informe o semestre letivo no formato AAAA/1 ou AAAA/2');
  if(!p.date)issues.push('informe a data da avaliação');
  else {
   const expected=inferredSemester(p.date);
   if(!expected)issues.push('a data deve estar entre fevereiro e junho ou entre agosto e dezembro');
   else if(term&&term!==expected)issues.push('a data corresponde a '+expected+'; confira o semestre letivo informado');
  }
  const assets=dcAssets(e);
  if(assets.some(a=>!a.scope))issues.push('há material com vínculo antigo; remova e reinsira para confirmar a questão');
  if(assets.some(a=>a.scope===p.sourceMode&&(a.scope==='bank'?!e.items.some(q=>q.id===a.itemId):!dcProLines(p.body).items.some(q=>q.num===a.q))))issues.push('há material ligado a uma questão removida ou sem número correspondente');
  if(p.sourceMode==='text'&&p.body.trim()){
   const items=dcProLines(p.body).items;
   if(!items.length)issues.push('identifique as questões com números: por exemplo, Questão 1, Questão 2');
   else {
    const numbers=items.map(x=>x.num),expected=items.map((_,i)=>i+1);
    if(new Set(numbers).size!==numbers.length)issues.push('há questão com numeração repetida');
    else if(numbers.some((v,i)=>v!==expected[i]))issues.push('a numeração deve começar em 1 e seguir em ordem, sem lacunas (encontrado: '+numbers.slice(0,18).join(', ')+')');
    if(String(e.target||'').trim()&&!items.some(x=>x.points!==''))issues.push('a prova tem valor total previsto, mas nenhuma questão traz pontos reconhecíveis');
   }
  }
  if(p.sourceMode==='text'){
   const rows=dcProLines(p.body).items;
   const withPoints=rows.filter(r=>r.points!=='');
   if(withPoints.length&&withPoints.length<rows.length)issues.push('há questões numeradas sem valor: informe os pontos de todas as questões com valor individual');
  }
  return [...new Set(issues)];
 };
 function gate(teacher){
  const e=exam(), p=dcProof(e);
  return teacher?[]:dcPaperIssues(e,p,false);
 }
 function showEditor(section='general'){
  dcProofOpen();
  const content=$('paperContentV14'), body=$('dcModalBody');
  if(content)content.hidden=false;
  body.insertAdjacentHTML('afterbegin','<div class="notice"><strong>Revisão antes de exportar</strong><br>Corrija cabeçalho, instruções e questões aqui. Depois, abra a prévia novamente para conferir o resultado.</div>');
  let target=section==='text'?$('paper_body'):$('paper_course');
  const e=exam(),p=dcProof(e);
  if(p.sourceMode==='bank'&&e.items.length&&content){
   const lines=e.items.map((q,i)=>'<li><button type="button" data-dc15-edit-output="'+esc(q.id)+'">Editar questão '+(i+1)+'</button> <small>'+esc((q.stem||q.command||'Questão sem texto').slice(0,115))+'</small></li>').join('');
   content.insertAdjacentHTML('beforeend','<section class="card" aria-label="Questões desta prova"><h3>Corrigir questões cadastradas</h3><ul>'+lines+'</ul></section>');
   if(section==='text')target=content.querySelector('[data-dc15-edit-output]')||target;
  }
  target?.focus();
 }
 const beforeOpen=dcProofOpen;
 dcProofOpen=function(){
  beforeOpen();
  const p=dcProof(),date=$('paper_date')?.closest('.field');
  if(date){date.insertAdjacentHTML('afterend','<div class="field"><label for="paper_academicTerm">Semestre letivo</label><select id="paper_academicTerm" data-paper="academicTerm" aria-describedby="dc15TermHint"></select><small id="dc15TermHint" role="status"></small></div>');periodOptions();periodNote();}
  const body=$('dcModalBody');const tip=body.querySelector(':scope > p');if(tip)tip.textContent='Este espaço é só para elaborar e revisar. Confira o cabeçalho e o conteúdo antes de exportar o arquivo que será utilizado fora do sistema.';
  const launch=body.querySelector('[data-paper-preview="student"]');const teacher=body.querySelector('[data-paper-preview="teacher"]');
  if(launch)launch.textContent='Conferir prova para o aluno';if(teacher)teacher.textContent='Conferir versão do professor';
 };
 const beforePreview=dcProofPreview;
 dcProofPreview=function(teacher){
  selectedTeacher=!!teacher;beforePreview(selectedTeacher);
  const body=$('dcModalBody'),toolbar=body.querySelector(':scope > .actions');
  $('dcModalTitle').textContent=teacher?'Conferência • versão do professor':'Conferência • prova para o aluno';
  const issues=gate(teacher);
  if(!toolbar)return;
  const edit=$('dcBackToPaper');if(edit){edit.textContent='Editar antes de exportar';edit.removeAttribute('id');edit.dataset.dc15ProofEdit='general';}
  const buttons=document.createElement('span');
  buttons.innerHTML='<button type="button" data-dc15-proof-edit="text">Corrigir questões</button> <button type="button" data-dc15-proof-switch="'+(teacher?'student':'teacher')+'">'+(teacher?'Conferir prova para o aluno':'Conferir versão do professor')+'</button>';
  toolbar.append(buttons);
  const q=dcProof(),e=exam();
  const info=document.createElement('aside');info.className='notice';info.setAttribute('aria-label','Conferência de saída');
  const title=document.createElement('strong');title.textContent=teacher?'Conferência do material docente':'Conferência da prova para o aluno';
  const detail=document.createElement('p');
  const count=q.sourceMode==='bank'?e.items.length:dcProLines(q.body).items.length;
  detail.textContent='Semestre letivo: '+(dc15NormalizeTerm(q.academicTerm)||'não informado')+' · '+count+' questão(ões) '+(q.sourceMode==='bank'?'cadastrada(s)':'numerada(s)')+'.';
  info.append(title,detail);toolbar.after(info);
  if(issues.length){
   const list=document.createElement('ul');
   for(const line of issues){const li=document.createElement('li');li.textContent=line;list.append(li);}
   info.append(list);
   for(const b of toolbar.querySelectorAll('[data-paper-docx],[data-paper-print],[data-paper-export]'))b.remove();
   const warning=document.createElement('div');warning.className='notice warn';warning.setAttribute('role','status');warning.textContent='Prova do aluno ainda não liberada. Corrija as pendências na edição; nada foi distribuído.';
   toolbar.after(warning);
  }
 };
 const beforeBankPrint=dcPrintPaper;
 dcPrintPaper=function(teacher,mode){
  if(!teacher){
   const e=exam(),p=dcProof(e), q=mode?{...p,sourceMode:mode}:p;
   const issues=dcPaperIssues(e,q,false);
   if(issues.length){toast('Revise a prova e corrija as pendências antes de exportar para o aluno.');return;}
  }
  return beforeBankPrint.apply(this,arguments);
 };
 document.addEventListener('input',ev=>{if(ev.target?.id==='paper_date')periodOptions();if(['paper_academicTerm','paper_date'].includes(ev.target?.id))periodNote();});
 function resumeProof(){if(returning)return;returning=true;queueMicrotask(()=>{returning=false;dcProofPreview(selectedTeacher);});}
 const beforeSave=saveItem;
 saveItem=function(){
  const target=proofItem;beforeSave();
  if(target&&editing===null){proofItem=null;resumeProof();}
 };
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('button');if(!b)return;
  if(b.dataset.paperDocx==='student'||b.dataset.paperExport==='student'||b.dataset.paperPrint==='student'){
   if(gate(false).length){ev.stopImmediatePropagation();toast('Corrija as pendências antes de exportar para o aluno.');return;}
  }
  if(b.dataset.dc15ProofEdit){showEditor(b.dataset.dc15ProofEdit);return;}
  if(b.dataset.dc15ProofSwitch){dcProofPreview(b.dataset.dc15ProofSwitch==='teacher');return;}
  if(b.dataset.dc15EditOutput){const q=exam().items.find(q=>q.id===b.dataset.dc15EditOutput);if(!q)return;
   proofItem=q.id;editItem(q.id);const body=$('dcModalBody');
   const line=body.querySelector('.actions');if(line)line.insertAdjacentHTML('beforeend','<button type="button" id="dc15_return_proof">Descartar edição e voltar à conferência</button>');return;
  }
  if(proofItem&&(b.dataset.action==='cancel-item'||b.id==='dc15_return_proof'||b.id==='closeModal')){
   if(editing&&!confirm('Descartar as alterações desta questão e voltar à conferência?')){ev.stopImmediatePropagation();return;}
   ev.stopImmediatePropagation();editing=null;proofItem=null;resumeProof();
  }
 },true);
 $('dcModal')?.addEventListener('cancel',ev=>{
  if(!proofItem)return;
  ev.preventDefault();
  if(editing&&!confirm('Descartar as alterações desta questão e voltar à conferência?'))return;
  editing=null;proofItem=null;resumeProof();
 });
 if(window.DC_TEST)Object.assign(window.DC_TEST,{dcAnswerSection,dcPaperIssues,dcProofPreview,inferredSemester,dc15NormalizeTerm});
})();

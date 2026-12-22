/* Regras de saída: resposta marcada nunca chega ao aluno, conferência preservada
   e campos do modelo institucional. */
(() => {
 'use strict';
 const MARK=/\s*[([]\s*(?:alternativa\s+|resposta\s+|letra\s+)?(?:correta|certa|gabarito|resposta)\s*[)\]]|\s*[✓✔☑✅]\uFE0F?/i;
 const LINE=/^\s*(?:resposta(?:\s+correta)?|gabarito|alternativa\s+correta)\s*[:–-]\s*(?:letra\s+|alternativa\s+)?\(?([A-E])\)?(?:\s*$|[\s.):–-])/i;
 const HEAD=/^\s*quest(?:ão|ao)\s*(?:discursiva\s*)?(?:n[º°.o]\s*)?(\d{1,3})|^\s*(\d{1,3})\s*[.)-]\s+\S/i;
 function scan(text){
  const out=[];let q=0;
  String(text||'').split('\n').forEach((line,i)=>{
   const h=line.match(HEAD);if(h)q=Number(h[1]||h[2]);
   const a=line.match(/^\s*\(?([A-Ea-e])[).]\s*\S/),l=line.match(LINE);
   if(l)out.push({i,q,label:l[1].toUpperCase(),drop:true});
   else if(MARK.test(line))out.push({i,q,label:a?a[1].toUpperCase():'',drop:false});
  });
  return out;
 }
 function separate(text){
  const found=scan(text),at=new Map(found.map(f=>[f.i,f])),key=[];
  const body=String(text||'').split('\n').map((line,i)=>{const f=at.get(i);if(!f)return line;if(f.q&&f.label&&!key.some(k=>k.q===f.q))key.push({q:f.q,label:f.label});return f.drop?null:line.replace(new RegExp(MARK.source,'gi'),'').trimEnd();}).filter(l=>l!==null).join('\n');
  return {body,key,count:found.length};
 }
 const keyText=key=>key.length?'GABARITO\n'+[...key].sort((a,b)=>a.q-b.q).map(k=>'Questão '+k.q+': '+k.label).join('\n'):'';
 const mergeKey=(old,key)=>{const fresh=key.filter(k=>!new RegExp('^\\s*quest(?:ão|ao)\\s*'+k.q+'\\s*:','im').test(old||''));return [String(old||'').trim(),keyText(fresh)].filter(Boolean).join('\n\n').slice(0,95000);};
 const where=f=>(f.q?'questão '+f.q:'texto inicial')+(f.label?', alternativa '+f.label:'');

 const answered=dcAnswerSection;
 dcAnswerSection=function(text){return answered(text)||scan(text).length>0;};
 const issuesBefore=dcPaperIssues;
 dcPaperIssues=function(e,p,teacher=false){
  let out=issuesBefore(e,p,teacher);
  if(p.sourceMode==='bank'){
   const pending=e.items.filter(q=>!criteria.every(([k])=>q.checks?.[k])).length,incomplete=e.items.map((q,i)=>warnings(q).length?i+1:0).filter(Boolean);
   out=out.flatMap(x=>x!=='confira e revise todas as questões'?[x]:[incomplete.length?'complete os campos da(s) questão(ões) '+incomplete.join(', '):'',pending?'falta a conferência do professor em '+pending+' questão(ões)':''].filter(Boolean));
   if(!teacher)e.items.forEach((q,i)=>{for(const [name,v] of [['enunciado',q.stem],['comando',q.command],...q.alternatives.map((a,j)=>['alternativa '+'ABCDE'[j],a])])if(MARK.test(v||''))out.push('há uma marca de resposta na questão '+(i+1)+', '+name);});
  }else if(!teacher){const f=scan(p.body);if(f.length)out.push('há resposta marcada em: '+f.slice(0,8).map(where).join('; ')+(f.length>8?' e mais '+(f.length-8):'')+'. Use “Separar gabarito do texto da prova”');}
  if(DC15Paper.isAI(p)){
   out=out.filter(x=>!/^(?:informe (?:a turma|o professor|o código da disciplina|a disciplina|a data da avaliação|um valor total)|confira a soma dos pontos|a soma|a prova tem valor|há questões numeradas sem valor|a data )/.test(x));
   if(!String(p.module||e.period||'').trim())out.push('informe o período ou módulo, que aparece no rodapé');
   if(!String(p.shift||'').trim())out.push('informe o turno, que aparece no rodapé');
  }
  return [...new Set(out)];
 };

 /* Avisos também aparecem quando há uma janela aberta. */
 const say=toast;
 toast=function(t){const box=$('dcToast'),open=document.querySelector('dialog[open]');(open||document.body).append(box);say(t);};
 $('dcModal')?.addEventListener('close',()=>document.body.append($('dcToast')));

 const select=(k,label,options,help='')=>'<div class="field" data-dc15-model-field="'+k+'"><label for="paper_'+k+'">'+label+'</label><select id="paper_'+k+'" data-paper="'+k+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>'+(help?'<small>'+help+'</small>':'')+'</div>';
 function sync(){const ai=dcProof().model==='ai';for(const el of document.querySelectorAll('[data-dc15-only-ai]'))el.hidden=!ai;for(const k of ['disciplineCode','teacher','group','target','date']){const f=$('paper_'+k)?.closest('.field');if(f)f.hidden=ai;}const tot=document.querySelector('[data-paper="totalChecked"]')?.closest('label');if(tot)tot.hidden=ai;}
 const openBefore=dcProofOpen;
 dcProofOpen=function(){
  openBefore();const p=dcProof(),grid=$('dcModalBody').querySelector('.grid');if(!grid)return;
  grid.insertAdjacentHTML('beforebegin','<div class="grid" id="dc15ModelFields">'+select('model','Tipo de prova',[['disciplina','Prova da disciplina (N1 ou N2)'],['ai','Avaliação Interdisciplinar / Teste de Progresso']])+select('columns','Distribuição na página',[['2','Duas colunas (modelo institucional)'],['1','Uma coluna']],'Questões discursivas ocupam a largura toda.')+dcProofField('module','Período ou módulo (rodapé)',p.module)+dcProofField('shift','Turno (rodapé)',p.shift)+'<div data-dc15-only-ai>'+dcProofField('general','Quantas questões iniciais são de Formação Geral',p.general,'number')+'</div><div data-dc15-only-ai>'+select('perception','Questões de percepção da prova',[['sim','Incluir as 5 questões do modelo'],['nao','Não incluir']])+'</div>'+select('aiNotice','Nota sobre uso de IA na prova',[['auto',p.sourceMode==='text'?'Escolha uma opção':'Automática: informa quando houver questão feita com IA'],['professor','Prova elaborada pelo professor, sem IA'],['sim','Houve apoio de IA nesta prova'],['nao','Não informar na prova']],'A Resolução CNE/CP nº 1/2026 exige que o uso seja informado (arts. 13 e 14).')+dcProofField('lines','Linhas por resposta discursiva (Enade: até 15)',p.lines,'number')+'</div>');
  for(const k of ['model','columns','perception','aiNotice'])$('paper_'+k).value=p[k];
  sync();
 };
 document.addEventListener('input',ev=>{if(ev.target?.id==='paper_model'){const p=dcProof();p.model=ev.target.value;persist();sync();}});

 const previewBefore=dcProofPreview;
 dcProofPreview=function(teacher){
  previewBefore(teacher);if(teacher)return;const e=exam(),p=dcProof(e),bar=$('dcModalBody').querySelector(':scope > .actions');if(!bar)return;
  if(p.sourceMode==='bank'&&e.items.some(q=>!criteria.every(([k])=>q.checks?.[k])))bar.insertAdjacentHTML('beforeend',' <button type="button" class="primary" data-qp-inspect>Fazer a conferência das questões</button>');
  if(p.sourceMode==='text'&&scan(p.body).length)bar.insertAdjacentHTML('beforeend',' <button type="button" class="primary" data-dc15-separate>Separar as respostas marcadas</button>');
 };
 function apply(){
  const p=dcProof(),r=separate(p.body);if(!r.count)return 0;
  const same=p.sourceHash&&p.sourceHash===DC15Integrity.hash(p.body);p.key=mergeKey(p.key,r.key);p.body=r.body;if(same)p.sourceHash=DC15Integrity.hash(p.body);dcProofReset(p);persist();
  if($('paper_body'))$('paper_body').value=p.body;if($('paper_key'))$('paper_key').value=p.key;return r.count;
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('button');if(!b)return;
  if(b.hasAttribute('data-dc15-separate')){const n=apply();dcProofOpen();$('paperContentV14').hidden=false;$('paper_body').focus();toast(n+' marca(s) de resposta retirada(s). O gabarito está no campo do professor; confira.');return;}
  if(b.id==='dcMoveAnswer'){const n=apply();if(n&&!answered(dcProof().body)){ev.stopImmediatePropagation();toast(n+' marca(s) de resposta retirada(s) do texto e levada(s) ao gabarito. Confira.');}}
 },true);

 /* Importação de prova em Word: letras automáticas, destaques e capa. */
 window.addEventListener('change',async ev=>{
  const el=ev.target;if(el?.id!=='dcPaperFile')return;const file=el.files?.[0];if(!file)return;
  if(/\.doc$/i.test(file.name)){ev.stopPropagation();el.value='';$('dcPaperFileStatus').textContent='Este é o formato antigo do Word (.doc). Abra o arquivo no Word, use “Salvar como” .docx e importe de novo.';return;}
  if(!/\.docx$/i.test(file.name))return;
  ev.stopPropagation();const e=exam(),status=$('dcPaperFileStatus'),before=$('paper_body').value;el.value='';status.textContent='Lendo o arquivo neste navegador…';
  try{
   const r=await DC15Word.readExam(file);if(exam()?.id!==e.id||!status.isConnected)return;
   if(r.text.length>95000)throw Error('O texto passou do limite de 95 mil caracteres. Divida a prova.');
   const items=dcProLines(r.text).items,p=document.createElement('p'),notes=[items.length+' questão(ões) reconhecida(s).'];
   if(r.key.length)notes.push(r.key.length+' resposta(s) destacada(s) no arquivo irão só para o gabarito do professor.');
   if(r.cover)notes.push('A capa foi retirada, porque o modelo gera uma nova.');
   if(r.perception)notes.push('As questões de percepção serão as do modelo.');
   const pics=r.assets.filter(a=>a.type==='image').length,tabs=r.assets.length-pics;if(pics||tabs)notes.push([pics?pics+' figura(s)':'',tabs?tabs+' tabela(s)':''].filter(Boolean).join(' e ')+' trazida(s) do arquivo; no texto, cada uma aparece como [FIGURA 1] ou [TABELA 1], e a posição pode ser mudada.');
   if(r.rich.length)notes.push('Negritos, itálicos, sublinhados, recuos e alinhamentos do Word foram mantidos.');
   if(r.equations)notes.push(r.equations+' equação(ões) do Word mantida(s). Na caixa de texto elas aparecem em uma linha, como (a+b)/(c); na prova, saem desenhadas. Se você editar essa linha, a equação passa a sair como texto.');
   if(r.boxed.length)notes.push('O texto que estava em caixas (questões '+r.boxed.join(', ')+') entrou em um quadro, no ponto onde a caixa estava presa no Word; confira a posição.');
   if(r.suspects.length)notes.push('Atenção: '+r.suspects.slice(0,12).map(x=>'na questão '+x.q+', só a alternativa '+x.label+' estava em '+x.name).join('; ')+'. Retirei esse destaque da prova, porque pode revelar a resposta. Se for o gabarito, registre-o no campo do professor.');
   if(r.loose.length)notes.push('Uma tabela mais complexa, na(s) questão(ões) '+r.loose.join(', ')+', virou texto corrido; confira.');
   if(r.figures.length)notes.push('Não consegui ler alguma figura ou gráfico das questões '+r.figures.join(', ')+'. No Word, copie a figura, cole como imagem (PNG) e importe de novo, ou anexe-a na edição da prova.');
   p.textContent=notes.join(' ')+' Confira o texto abaixo antes de usar.';
   const label=document.createElement('label');label.textContent='Prévia do texto extraído';const area=document.createElement('textarea');area.rows=8;area.maxLength=95000;area.value=r.text;label.append(area);
   const use=document.createElement('button');use.type='button';use.className='primary';use.textContent='Usar texto da prévia';
   const drop=document.createElement('button');drop.type='button';drop.textContent='Descartar prévia';status.replaceChildren(p,label,use,drop);
   drop.onclick=()=>{status.textContent='Prévia descartada. O rascunho foi preservado.';};
   use.onclick=()=>{
    const text=area.value.trim();if(!text||exam()?.id!==e.id)return;
    if($('paper_body').value!==before){toast('O rascunho mudou depois da seleção. Reabra o arquivo para preservar essas mudanças.');return;}
    if(before.trim()&&!confirm('Substituir o texto atual pelo texto conferido na prévia?'))return;
    const q=dcProof(e);q.body=text;q.key=mergeKey(before.trim()?'':q.key,r.key);if(r.isAI){q.model='ai';q.perception=r.perception?'sim':q.perception;}
    const parts=r.assets.filter(a=>text.includes('['+a.ref+']')).map((a,i)=>({...a,id:'w'+Date.now().toString(36)+i,scope:'text',caption:'',source:''}));
    const kept=(Array.isArray(e.paperAssets)?e.paperAssets:[]).filter(a=>!(a.scope==='text'&&(a.ref||before.trim())));e.paperAssets=[...kept,...parts].slice(0,16);e.paperRich=r.rich;
    q.sourceHash=DC15Integrity.hash(r.text);if(q.aiNotice!=='auto')q.aiNotice='auto';if($('paper_aiNotice'))$('paper_aiNotice').value='auto';
    dcProofReset(q);persist();if($('assetList'))$('assetList').innerHTML=dcProAssetList();$('paper_body').value=q.body;$('paper_key').value=q.key;if($('paper_model'))$('paper_model').value=q.model;if($('paper_perception'))$('paper_perception').value=q.perception;sync();
    status.textContent='Texto aplicado ao rascunho. Confira antes de usar.'+(r.figures.length?' Reinsira as figuras das questões '+r.figures.join(', ')+'.':'');$('paper_body').focus();
   };
  }catch(err){if(status.isConnected)status.textContent=String(err?.message||'Não foi possível ler o arquivo.');}
 },true);
 window.DC15Rules=Object.freeze({scan,separate,mergeKey});
 if(window.DC_TEST)Object.assign(window.DC_TEST,{dcAnswerSection,dcPaperIssues,dcProofOpen,dcProofPreview});
})();

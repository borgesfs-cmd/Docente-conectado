(() => {
'use strict';
const LIMIT=100, MAX_TEXT=1024*1024, MAX_EXAM=500;
const qLimits={tema:180,competencia:2000,enunciado:16000,comando:8000,justificativa:12000,distratores:12000,potencialDiscriminativo:40,baseDiscriminativa:1800,baseDificuldade:1800,abrangenciaConteudo:30,conteudosNecessarios:1800,provedorIA:80,modeloIA:160,respostaEsperada:12000,rubrica:12000,fonte:2000};
const allowed=new Set([...Object.keys(qLimits),'tipo','bloom','dificuldade','pontos','alternativas','gabarito']);
const typesDic={'objetiva':'Objetiva','discursiva':'Discursiva','estudo de caso':'Estudo de caso'};
const diffDic={'facil':'Fácil','media':'Média','dificil':'Difícil'};
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const size=s=>new TextEncoder().encode(s).length;
const fingerprint=q=>norm(q.stem)+'\0'+norm(q.command);
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const topic=q=>typeof q.dc15Topic==='string'?q.dc15Topic.slice(0,180):'';
const n2=x=>Number(x.toFixed(6));
const fmt=x=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(n2(x));
const example={schemaVersion:1,questoes:[{
 tipo:'Objetiva',tema:'Pesquisa científica',competencia:'Distinguir associação de causalidade',bloom:4,dificuldade:'Média',baseDificuldade:'Exige interpretar a relação entre variáveis, mas o texto é curto e o conteúdo é central na disciplina.',abrangenciaConteudo:'Pontual',conteudosNecessarios:'Associação entre variáveis; diferença entre associação e inferência causal.',potencialDiscriminativo:'Médio',baseDiscriminativa:'Os distratores representam confusão entre associação e causalidade; a alternativa correta exige reconhecer o limite inferencial.',pontos:2,
 enunciado:'Um estudo observa associação entre duas variáveis, sem controlar outros fatores.',comando:'Qual conclusão os dados sustentam?',
 alternativas:['Há associação, mas não demonstração de causa.','A primeira variável prova a causa.','A segunda variável prova a causa.'],
 gabarito:'A',justificativa:'O desenho não sustenta inferência causal.',distratores:'B e C trocam associação por prova causal.',fonte:'Exemplo didático fictício'
},{
 tipo:'Discursiva',tema:'Pesquisa científica',competencia:'Propor critérios de comparação',bloom:6,dificuldade:'Média',baseDificuldade:'Exige formular e justificar critérios; a dificuldade real depende da familiaridade com o conteúdo.',abrangenciaConteudo:'Integrada',conteudosNecessarios:'Definição de critérios observáveis; comparação de estratégias; justificativa metodológica.',potencialDiscriminativo:'Não estimável',baseDiscriminativa:'Sem aplicação e rubrica analisada junto a respostas, não se atribui potencial discriminativo ao item.',pontos:3,
 enunciado:'Uma equipe precisa comparar duas estratégias de ensino.',comando:'Proponha dois critérios de comparação.',
 respostaEsperada:'Critérios observáveis, aplicados da mesma maneira aos grupos.',rubrica:'1,5 ponto por critério observável e justificado.',fonte:'Exemplo didático fictício'
}]};
function validateRow(x){
 if(!obj(x))throw Error('A questão precisa ser um objeto JSON.');
 const bad=Object.keys(x).filter(k=>!allowed.has(k));
 if(bad.length)throw Error('Há campos não previstos no modelo. Use os nomes do exemplo.');
 const type=typesDic[norm(x.tipo)], difficulty=diffDic[norm(x.dificuldade)];
 if(!own(typesDic,norm(x.tipo))||!own(diffDic,norm(x.dificuldade)))throw Error('Informe tipo e dificuldade conforme o modelo.');
 if(!Number.isInteger(x.bloom)||x.bloom<1||x.bloom>6)throw Error('Bloom deve ser um número inteiro de 1 a 6.');
 if(typeof x.pontos!=='number'||!Number.isFinite(x.pontos)||x.pontos<0||x.pontos>10000)throw Error('Pontos deve ser um número entre 0 e 10.000.');
 const fields={};
 for(const [key,lim] of Object.entries(qLimits)){
  const v=own(x,key)?x[key]:'';
  if(typeof v!=='string'||v.length>lim)throw Error('Campo '+key+' inválido ou acima de '+lim+' caracteres.');
  fields[key]=v.trim();
 }
 if(fields.potencialDiscriminativo&&!['Alto','Médio','Baixo','Não estimável'].includes(fields.potencialDiscriminativo))throw Error('Potencial discriminativo previsto: use Alto, Médio, Baixo ou Não estimável.');
 if(fields.abrangenciaConteudo&&!['Pontual','Integrada','Ampla'].includes(fields.abrangenciaConteudo))throw Error('Abrangência do conteúdo: use Pontual, Integrada ou Ampla.');
 if(!fields.enunciado||!fields.comando)throw Error('Enunciado e comando são obrigatórios.');
 let alternatives=['','','','',''],correct='';
 if(type==='Objetiva'){
  if(!Array.isArray(x.alternativas)||x.alternativas.length<3||x.alternativas.length>5||x.alternativas.some(v=>typeof v!=='string'||!v.trim()||v.length>4500))throw Error('Inclua de 3 a 5 alternativas válidas.');
  if(typeof x.gabarito!=='string'||!(/^[A-E]$/i).test(x.gabarito.trim()))throw Error('Gabarito: informe a letra da alternativa correta.');
  correct=String('ABCDE'.indexOf(x.gabarito.trim().toUpperCase()));
  if(Number(correct)>=x.alternativas.length)throw Error('O gabarito aponta para alternativa inexistente.');
  alternatives=alternatives.map((_,i)=>(x.alternativas[i]||'').trim());
 }else if(own(x,'alternativas')||own(x,'gabarito'))throw Error('Use respostaEsperada e rubrica em vez de alternativas e gabarito para esta questão.');
 return {...freshItem(),type,bloom:levels[x.bloom-1],difficulty,points:x.pontos,dc15Topic:fields.tema,
 competency:fields.competencia,stem:fields.enunciado,command:fields.comando,alternatives,correct,
 justification:fields.justificativa,distractors:fields.distratores,discriminationPotential:fields.potencialDiscriminativo,discriminationBasis:fields.baseDiscriminativa,difficultyBasis:fields.baseDificuldade,contentScope:fields.abrangenciaConteudo,requiredContent:fields.conteudosNecessarios,aiProvider:fields.provedorIA,aiModel:fields.modeloIA,expected:fields.respostaEsperada,rubric:fields.rubrica,source:fields.fonte,checks:{}};
}
function parseBatch(raw,e=exam()){
 if(!raw.trim())throw Error('Cole ou selecione um arquivo JSON primeiro.');
 if(size(raw)>MAX_TEXT)throw Error('O lote precisa ter até 1 MB.');
 let x;try{x=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw Error('JSON inválido. Baixe o exemplo e confira vírgulas e aspas.');}
 if(!obj(x)||Object.keys(x).some(k=>!['schemaVersion','questoes'].includes(k))||x.schemaVersion!==1||!Array.isArray(x.questoes)||!x.questoes.length||x.questoes.length>LIMIT)throw Error('Use o formato {schemaVersion: 1, questoes: [...]} com 1 a 100 questões; backups completos não entram por aqui.');
 const known=new Set(e.items.map(fingerprint)),seen=new Set();
 return x.questoes.map((v,i)=>{
  try{
   const q=validateRow(v),key=fingerprint(q),duplicate=known.has(key)||seen.has(key);
   seen.add(key);
   return {i,q,duplicate};
  }catch(err){return {i,error:err.message};}
 });
}
function append(list,e=exam()){
 if(!list.length)throw Error('Selecione pelo menos uma questão.');
 const before=e.items;
 const seen=new Set(before.map(fingerprint)),ids=new Set(before.map(q=>q.id));
 const additions=[];
 for(const q of list){
  const key=fingerprint(q);
  if(seen.has(key))continue;
  seen.add(key);
  let id;do{id=uid();}while(ids.has(id));ids.add(id);
  additions.push({...structuredClone(q),id,checks:{}});
 }
 if(!additions.length)throw Error('Essas questões já estão na avaliação.');
 if(before.length+additions.length>MAX_EXAM)throw Error('Cada avaliação comporta até 500 questões.');
 e.items=[...before,...additions];persist();
 if(saveFailure){e.items=before;throw Error('Não foi possível salvar. Nenhuma questão foi adicionada. Faça um backup e libere espaço neste navegador.');}
 return additions.length;
}
function coverage(e){
 const counts=(field,empty)=>{const t=new Map();for(const q of e.items){const v=String(field(q)||'').trim()||empty,k=norm(v);let x=t.get(k);if(!x)t.set(k,x={name:v,count:0,points:0});x.count++;x.points+=q.points;}return [...t.values()].sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name,'pt-BR'));};
 const topics=counts(q=>topic(q),'Sem tema'),bloom=counts(q=>q.bloom,'Pendente'),competencies=counts(q=>q.competency,'Sem competência');
 const formats=counts(q=>q.type,'Pendente'),difficulty=counts(q=>q.difficulty,'Pendente'),total=dcBankTotal(e),fp=new Map();
 e.items.forEach((q,i)=>{if(!q.stem.trim()&&!q.command.trim())return;const k=fingerprint(q);if(!fp.has(k))fp.set(k,[]);fp.get(k).push(i+1);});
 const duplicates=[...fp.values()].filter(a=>a.length>1);
 const reviewed=e.items.filter(q=>criteria.every(([k])=>q.checks?.[k])).length;
 return {topics,bloom,competencies,formats,difficulty,total,duplicates,reviewed};
}
function coverageView(e){
 if(!e.items.length)return '<p class="muted">Cadastre questões para ver a distribuição.</p>';
 const c=coverage(e),table=(title,rows)=>'<details><summary>'+title+'</summary><div class="scroll"><table><thead><tr><th scope="col">Categoria</th><th scope="col">Itens</th><th scope="col">Pontos</th></tr></thead><tbody>'+rows.map(x=>'<tr><th scope="row">'+esc(x.name)+'</th><td>'+x.count+'</td><td>'+fmt(x.points)+'</td></tr>').join('')+'</tbody></table></div></details>';
 const duplicate=c.duplicates.length?'<p class="notice warn">Conferir enunciados e comandos repetidos: '+c.duplicates.map(x=>x.map(n=>'Q'+n).join(' / ')).join('; ')+'.</p>':'';
 const points=c.total.mismatch?'<p class="notice warn">A prova distribui '+fmt(c.total.total)+' pontos; total previsto: '+esc(c.total.target)+'.</p>':'';
 return '<p><strong>'+e.items.length+'</strong> questão(ões) · <strong>'+fmt(c.total.total)+'</strong> pontos · <strong>'+c.reviewed+'/'+e.items.length+'</strong> com checklist completo.</p>'+points+duplicate+
 table('Temas',c.topics)+table('Competências',c.competencies)+table('Bloom pretendido',c.bloom)+table('Formato',c.formats)+table('Dificuldade estimada',c.difficulty)+
 '<p class="muted">A matriz mostra o que foi cadastrado; não mede dificuldade real nem substitui revisão pedagógica.</p>';
}
let pending=null,pendingFile=0;
function openImport(){
 pending=null;pendingFile++;
 modal('Importar questões em lote',`<p>O lote acrescenta questões à avaliação aberta. Não altera questões existentes nem importa um backup completo. O professor confirma após a prévia.</p><div class="field"><label for="dc15BankFile">Arquivo JSON (até 1 MB)</label><input id="dc15BankFile" type="file" accept=".json,application/json"></div><div class="field"><label for="dc15BankRaw">Ou cole o JSON das questões</label><textarea id="dc15BankRaw" rows="9" spellcheck="false" maxlength="1048576"></textarea></div><div class="actions"><button type="button" class="primary" data-dc15-bank="preview">Validar e ver prévia</button><button type="button" data-dc15-bank="example">Baixar JSON de exemplo</button><button type="button" data-dc15-bank="prompt">Copiar instrução para o chat</button></div><p id="dc15BankStatus" role="status" aria-live="polite"></p><div id="dc15BankPreview"></div>`);
}
function importStatus(s){const el=$('dc15BankStatus');if(el)el.textContent=s;}
function preview(){
 const e=exam(),raw=$('dc15BankRaw').value;pending=null;$('dc15BankPreview').replaceChildren();
 const list=parseBatch(raw,e),ok=list.filter(x=>x.q&&!x.duplicate).length;
 pending={examId:e.id,raw,list};
 importStatus(ok+' nova(s) · '+list.filter(x=>x.duplicate).length+' repetida(s) · '+list.filter(x=>x.error).length+' inválida(s).');
 $('dc15BankPreview').innerHTML='<ol>'+list.map(r=>'<li>'+(r.error?'Não será importada: '+esc(r.error):r.duplicate?'Ignorada: enunciado e comando já presentes.':'<label><input type="checkbox" data-dc15-pick="'+r.i+'" checked> '+esc(r.q.stem.slice(0,185))+' · '+esc(r.q.type)+' · '+fmt(r.q.points)+' p.</label>')+'</li>').join('')+'</ol>'+(ok?'<button type="button" class="primary" data-dc15-bank="commit">Adicionar selecionadas à avaliação</button>':'');
}
function sourceResults(e=exam()){
 const term=norm($('dc15FindQuery').value),t=$('dc15FindType').value,b=$('dc15FindBloom').value,d=$('dc15FindDiff').value;
 const existing=new Set(e.items.map(fingerprint)),hits=[],seen=new Set();let total=0;
 for(const ex of bank.exams){
  if(ex.id===e.id)continue;
  for(const q of ex.items){
   const key=fingerprint(q);if(seen.has(key)||existing.has(key)||!q.stem.trim()&&!q.command.trim())continue;
   if(t&&q.type!==t||b&&q.bloom!==b||d&&q.difficulty!==d)continue;
   const hay=norm([q.stem,q.command,q.competency,topic(q),ex.discipline,ex.title].join(' '));
   if(term&&!term.split(' ').every(w=>hay.includes(w)))continue;
   seen.add(key);total++;if(hits.length<60)hits.push({q,ex});
  }
 }
 $('dc15FindStatus').textContent=total?total+' resultado(s).'+(total>60?' Primeiros 60; refine sua busca.':''):'Nenhuma questão disponível nas outras avaliações locais para estes filtros.';
 $('dc15FindResults').innerHTML=hits.map(({q,ex})=>'<article class="item"><p><strong>'+esc(q.stem.slice(0,205)||q.command.slice(0,205))+'</strong></p><p>'+esc([topic(q),q.competency,q.type,q.bloom,q.difficulty].filter(Boolean).join(' · '))+'</p><small>Origem: '+esc(ex.title)+' · '+esc(ex.discipline)+' · '+fmt(q.points)+' p.</small><div class="actions"><button type="button" data-dc15-bank="copy" data-dc15-ex="'+esc(ex.id)+'" data-dc15-id="'+esc(q.id)+'">Copiar para esta avaliação</button></div></article>').join('');
}
function openSearch(){
 const opts=(xs)=>'<option value="">Todos</option>'+xs.map(v=>'<option>'+esc(v)+'</option>').join('');
 modal('Buscar questões no banco local',`<p>Busque nas outras avaliações deste navegador. A cópia é independente e será marcada para revisão. Anexos do modelo de prova não são copiados.</p><div class="grid"><div class="field"><label for="dc15FindQuery">Tema, competência ou palavra</label><input id="dc15FindQuery" maxlength="180" type="search"></div><div class="field"><label for="dc15FindType">Formato</label><select id="dc15FindType">${opts(types)}</select></div><div class="field"><label for="dc15FindBloom">Bloom pretendido</label><select id="dc15FindBloom">${opts(levels)}</select></div><div class="field"><label for="dc15FindDiff">Dificuldade estimada</label><select id="dc15FindDiff">${opts(['Fácil','Média','Difícil'])}</select></div></div><button type="button" data-dc15-bank="find">Buscar</button><p id="dc15FindStatus" role="status"></p><div id="dc15FindResults"></div>`);
 sourceResults();
}
const priorEdit=editItem;
editItem=function(id){
 priorEdit(id);
 const field=$('i_competency')?.closest('.wide');
 if(field&&editing)field.insertAdjacentHTML('beforebegin',`<div class="wide field"><label for="i_dc15Topic">Tema (opcional)</label><input id="i_dc15Topic" data-item="dc15Topic" maxlength="180" value="${esc(topic(editing))}"><small>Usado para busca e matriz da avaliação.</small></div>`);
};
const priorBank=qpBankView;
qpBankView=function(e){
 return '<section class="card" aria-label="Banco local de questões"><h3>Banco local e matriz da prova</h3><p>Reaproveite questões de outras avaliações deste navegador ou importe um lote estruturado. Nada é enviado à internet nem vinculado ao plano de ensino.</p><div class="actions"><button type="button" data-dc15-bank="open-search">Buscar no banco local</button><button type="button" data-dc15-bank="open-import">Importar questões em JSON</button></div><h4>Cobertura pedagógica</h4>'+coverageView(e)+'</section>'+priorBank(e);
};
document.addEventListener('input',ev=>{
 const id=ev.target.id;
 if(id==='dc15BankRaw'){pending=null;$('dc15BankPreview')?.replaceChildren();importStatus('Valide o texto para atualizar a prévia.');}
 if(id==='dc15FindQuery')sourceResults();
});
document.addEventListener('change',async ev=>{
 const target=ev.target,id=target.id;
 if(['dc15FindType','dc15FindBloom','dc15FindDiff'].includes(id))sourceResults();
 if(id!=='dc15BankFile')return;
 const f=target.files?.[0];target.value='';if(!f)return;
 const seq=++pendingFile,eid=exam().id,old=$('dc15BankRaw')?.value||'';
 try{
  if(f.size>MAX_TEXT)throw Error('O arquivo precisa ter até 1 MB.');
  const s=await f.text();if(!target.isConnected||seq!==pendingFile||exam().id!==eid)return;
  const raw=$('dc15BankRaw');if(raw.value!==old)throw Error('O texto mudou durante a leitura. O conteúdo do campo foi preservado.');
  raw.value=s;preview();
 }catch(err){if(target.isConnected&&seq===pendingFile){pending=null;$('dc15BankPreview')?.replaceChildren();importStatus(err.message);}}
});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest?.('button[data-dc15-bank]');if(!b)return;
 const a=b.dataset.dc15Bank;
 try{
  if(a==='open-import'){openImport();return;}
  if(a==='open-search'){openSearch();return;}
  if(a==='example'){download('exemplo_questoes_docente_conectado.json',JSON.stringify(example,null,2));return;}
  if(a==='prompt'){
   const msg='Retorne somente JSON válido, sem crases, seguindo este modelo. Use de 3 a 5 alternativas em questões objetivas com gabarito por letra. Em discursivas e estudos de caso use respostaEsperada e rubrica. Não invente fontes. O professor revisará tudo. Exemplos de campos e valores:\n'+JSON.stringify(example,null,2);
   try{await navigator.clipboard.writeText(msg);importStatus('Instrução copiada. Cole no chat de sua escolha.');}
   catch{const field=$('dc15BankCopy');if(field){field.value=msg;field.select();return;}const x=document.createElement('textarea');x.id='dc15BankCopy';x.setAttribute('aria-label','Instrução para copiar manualmente');x.value=msg;x.readOnly=true;b.parentElement.after(x);x.focus();x.select();importStatus('Copie manualmente o texto selecionado.');}
   return;
  }
  if(a==='preview'){preview();return;}
  if(a==='find'){sourceResults();return;}
  if(a==='commit'){
   if(!pending||pending.examId!==exam().id||pending.raw!==$('dc15BankRaw').value)throw Error('O lote mudou. Valide novamente.');
   const made=append(pending.list.filter(r=>r.q&&!r.duplicate&&$('dc15BankPreview').querySelector('[data-dc15-pick="'+r.i+'"]')?.checked).map(r=>r.q));
   pending=null;$('dcModal').close();render();toast(made+' questão(ões) adicionada(s), pendentes de revisão.');return;
  }
  if(a==='copy'){
   const ex=bank.exams.find(x=>x.id===b.dataset.dc15Ex),q=ex?.items.find(x=>x.id===b.dataset.dc15Id);
   if(!q||ex.id===exam().id)throw Error('A questão de origem não está disponível.');
   append([q]);render();sourceResults();$('dc15FindStatus').textContent='Questão copiada. Revise a cópia na avaliação atual.';return;
  }
 }catch(err){
  if($('dc15BankStatus'))importStatus(err.message);
  else if($('dc15FindStatus'))$('dc15FindStatus').textContent=err.message;
  else toast(err.message);
 }
});
window.DC15Bank=Object.freeze({validateRow,parseBatch,append,coverage,formatVersion:1});
})();

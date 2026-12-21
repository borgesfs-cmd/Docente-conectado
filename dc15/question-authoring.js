/* Question authoring: local AI draft, copyable AI prompt and question visuals. */
(() => {
 'use strict';
 const oldPrepare=qpPrepareView;
 const oldPrompt=qpBuildPrompt;
 const imageHits=new Map();
 const previewStyle=document.createElement('style');
 previewStyle.textContent='.dc15-draft-preview{border:1px solid var(--line);border-radius:14px;background:#fff;padding:clamp(16px,3vw,26px);margin:12px 0 18px;box-shadow:0 4px 16px #102d520d}.dc15-draft-meta{margin:0 0 18px;color:var(--muted);font-size:.88rem;font-weight:650}.dc15-draft-block{margin:0 0 18px}.dc15-draft-block:last-child{margin-bottom:0}.dc15-draft-block h4{margin:0 0 6px;color:var(--navy);font-size:1rem}.dc15-draft-block p{margin:0;white-space:pre-wrap;line-height:1.7}.dc15-draft-block ol{margin:8px 0 0;padding-left:2rem}.dc15-draft-block li{padding:7px 10px;margin:5px 0;line-height:1.6;border-radius:8px}.dc15-draft-block li.dc15-draft-correct{background:#eaf5ee;border-left:4px solid #27804b;font-weight:600}.dc15-json-editor{margin:16px 0;border-top:1px solid var(--line);padding-top:12px}.dc15-json-editor summary{cursor:pointer;color:var(--blue);font-weight:650;padding:8px 0}.dc15-json-editor textarea{min-height:220px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.88rem}';
 document.head.appendChild(previewStyle);
 const visualNames={chart:'gráfico',table:'tabela',image:'imagem ou fotografia',charge:'charge ou ilustração'};
 function previewDraft(raw){
  const host=$('dc15QuestionPreview');if(!host)return;
  try{
   const root=JSON.parse(raw),q=root?.questoes?.[0];if(!q){host.innerHTML='<p class="muted">A prévia aparecerá quando houver uma questão válida no rascunho.</p>';return;}
   const block=(title,value)=>String(value||'').trim()?'<section class="dc15-draft-block"><h4>'+esc(title)+'</h4><p>'+esc(String(value).trim())+'</p></section>':'';
   const alternatives=Array.isArray(q.alternativas)?'<section class="dc15-draft-block"><h4>Alternativas</h4><ol type="A">'+q.alternativas.map((x,i)=>'<li'+(String(q.gabarito||'').toUpperCase()==='ABCDE'[i]?' class="dc15-draft-correct"':'')+'>'+esc(x)+'</li>').join('')+'</ol></section>':'';
   const meta=[q.tipo,q.tema,'Bloom '+q.bloom,q.dificuldade,(q.pontos??'')+' ponto(s)'].filter(Boolean).map(esc).join(' · ');
   host.innerHTML='<article class="dc15-draft-preview"><p class="dc15-draft-meta">'+meta+'</p>'+block('Competência avaliada',q.competencia)+block('Situação / enunciado',q.enunciado)+block('Comando',q.comando)+alternatives+block(q.tipo==='Objetiva'?'Gabarito':'Resposta esperada',q.tipo==='Objetiva'?q.gabarito:q.respostaEsperada)+block('Justificativa',q.justificativa)+block('Análise dos distratores',q.distratores)+block('Potencial discriminativo previsto (qualitativo)',q.potencialDiscriminativo)+block('Base da estimativa de discriminação',q.baseDiscriminativa)+block('Dificuldade prevista',q.dificuldade)+block('Base da estimativa de dificuldade',q.baseDificuldade)+block('Abrangência do conteúdo',q.abrangenciaConteudo)+block('Conteúdos necessários para responder',q.conteudosNecessarios)+block('IA utilizada',q.provedorIA&&q.modeloIA?q.provedorIA+' · '+q.modeloIA:'Não identificada')+block('Critérios de correção',q.rubrica)+block('Fonte',q.fonte)+'</article>';
  }catch{host.innerHTML='<p class="muted">Não foi possível montar a prévia. Revise o JSON editável abaixo.</p>';}
 }
 const visualState=e=>{if(!e.questionVisuals||typeof e.questionVisuals!=='object')e.questionVisuals={chart:false,table:false,image:false,charge:false,details:''};return e.questionVisuals;};
 function visualCard(e){
  const v=visualState(e);
  return '<section class="card" aria-labelledby="dc15VisualPromptTitle"><h3 id="dc15VisualPromptTitle">Gráficos, tabelas, imagens e charges no pedido à IA</h3><p>Marque os materiais que o pedido deve considerar. O prompt pedirá posição, legenda, descrição acessível e fonte quando necessária. A IA externa pode criar a proposta visual; confira dados, direitos e adequação antes de usar.</p><div class="qp-output-grid">'+Object.entries(visualNames).map(([key,label])=>'<label class="qp-output"><input type="checkbox" data-dc15-visual="'+key+'" '+(v[key]?'checked':'')+'><span><strong>'+esc(label[0].toUpperCase()+label.slice(1))+'</strong></span></label>').join('')+'</div><div class="field"><label for="dc15VisualDetails">O que o material precisa mostrar? (opcional)</label><textarea id="dc15VisualDetails" data-dc15-visual-details maxlength="1800" placeholder="Ex.: comparar três condições experimentais; usar somente os dados fornecidos; inserir a tabela após a questão 2.">'+esc(v.details||'')+'</textarea></div><p class="muted">Gráficos e tabelas podem ser montados no próprio HTML, e imagens podem ser anexadas ou pesquisadas na Wikimedia Commons durante a configuração da prova.</p></section>';
 }
 function localCard(e){
  const c=qpConfig(e);
  if(qpModeNeedsSource(c))return '';
  return '<section class="card dc15-local-question" aria-labelledby="dc15LocalQuestionTitle"><h3 id="dc15LocalQuestionTitle">Gerar uma questão com IA</h3><p>Gera um rascunho por vez a partir do conteúdo e das competências informados. Com uma chave Groq configurada no servidor, tenta primeiro os modelos gratuitos da Groq; se não estiver configurada, usa o Vercel AI Gateway. As credenciais ficam no servidor e nunca são enviadas ao navegador. Se a nuvem não responder, oferece o modelo local (WebGPU). A questão aparece em uma prévia organizada; o rascunho técnico continua disponível para edição e validação. Não envie dados pessoais ou conteúdo sigiloso.</p><div class="grid"><div class="field"><label for="dc15LocalQuestionType">Formato da questão</label><select id="dc15LocalQuestionType"><option>Objetiva</option><option>Discursiva</option><option>Estudo de caso</option></select></div><div class="field"><label for="dc15LocalQuestionPoints">Pontuação</label><input id="dc15LocalQuestionPoints" type="number" min="0" max="10000" step="any" value="1"></div></div><div class="actions"><button type="button" class="primary" id="dc15GenerateQuestion">Gerar rascunho com IA</button></div><p id="dc15LocalQuestionStatus" role="status" aria-live="polite"></p><div id="dc15LocalQuestionResult" hidden><section aria-labelledby="dc15PreviewTitle"><h4 id="dc15PreviewTitle">Prévia da questão</h4><div id="dc15QuestionPreview" aria-live="polite"></div></section><details class="dc15-json-editor"><summary>Editar rascunho técnico (JSON)</summary><div class="field"><label for="dc15LocalQuestionJSON">JSON editável</label><textarea id="dc15LocalQuestionJSON" rows="12" spellcheck="false" maxlength="50000"></textarea><small>Use esta área quando precisar corrigir diretamente a estrutura. A prévia acima acompanha as alterações.</small></div></details><div class="actions"><button type="button" class="primary" id="dc15AddLocalQuestion">Validar e acrescentar ao banco</button><button type="button" id="dc15CopyQuestionJSON">Copiar JSON</button></div></div></section>';
 }
 qpPrepareView=function(e){
  let html=oldPrepare(e);
  const action='<div class="qp-final-action">';
  const card=visualCard(e)+localCard(e);
  if(html.includes(action))html=html.replace(action,card+action);
  return html;
 };
 qpBuildPrompt=function(e=exam()){
  const text=oldPrompt(e),v=visualState(e),selected=Object.keys(visualNames).filter(k=>v[k]);
  let add='\n\nPADRÃO DE QUALIDADE E FORMATAÇÃO — APLICAR A CADA QUESTÃO\n';
  add+='1. Contexto e enunciado: construa uma situação específica, plausível e pertinente ao conteúdo; forneça os dados necessários e explique o cenário sem criar contexto decorativo. O enunciado deve permitir entender o problema sem depender de informação não apresentada. Evite frases telegráficas, generalidades, ambiguidades, pistas involuntárias e juízos que o caso não sustenta.\n';
  add+='2. Comando: formule uma tarefa direta e inequívoca, compatível com o nível de Bloom solicitado e com uma única operação cognitiva principal.\n';
  add+='3. Alternativas objetivas: use uma resposta correta defensável e distratores plausíveis, homogêneos em extensão, forma gramatical e nível de detalhe. Cada distrator deve representar um erro conceitual ou raciocínio equivocado identificável; não use opções absurdas, sobrepostas, parcialmente corretas por ambiguidade, nem diferenças de redação que revelem o gabarito. Faça com que a questão diferencie quem compreendeu o conceito de quem comete esses erros previstos. No campo distratores, explique separadamente por que cada alternativa incorreta pode atrair quem tem aquele equívoco e por que está errada neste caso.\n';
  add+='4. Gabarito e rubrica: explique o raciocínio que torna a resposta correta e vincule-o aos dados do enunciado. Para discursivas e estudos de caso, forneça resposta esperada e critérios observáveis com pontuação explícita; aceite respostas alternativas fundamentadas quando cabível.\n';
  add+='5. Conteúdo e estimativas pré-aplicação: em conteudosNecessarios, liste os conceitos efetivamente necessários para responder, sem incluir tópicos acessórios. Classifique abrangenciaConteudo como Pontual (um conceito focal), Integrada (articulação de alguns conceitos) ou Ampla (vários tópicos/etapas do conteúdo do curso). Classifique a dificuldade como Fácil, Média ou Difícil e justifique em baseDificuldade, considerando Bloom como apenas um fator, junto com abrangência e familiaridade do conteúdo, quantidade de etapas de raciocínio, carga de leitura e plausibilidade dos distratores. Bloom descreve demanda cognitiva, não determina a dificuldade. Para item objetivo, classifique potencialDiscriminativo como Alto, Médio, Baixo ou Não estimável e justifique em baseDiscriminativa considerando o conhecimento necessário e se os distratores representam erros plausíveis que distinguem compreensão de concepções equivocadas. Para item discursivo/caso, use Não estimável se não houver base suficiente. Essas são estimativas qualitativas do desenho, não índices psicométricos observados. Não declare discriminação, dificuldade empírica ou parâmetros TRI como medidos antes da aplicação; índices empíricos exigem respostas reais e análise apropriada.\n';
  add+='6. Apresentação: na versão de leitura, mostre em blocos separados competência, situação/enunciado, comando, alternativas, gabarito e justificativas. Identifique cada questão com numeração estável e mantenha a mesma estrutura em todos os itens.\n';
  add+='7. Controle final: antes de entregar, confira alinhamento entre competência, conteúdo, Bloom, enunciado, comando e gabarito; confira se não há informação inventada, erro conceitual, pistas, repetição ou contradição. Se faltarem dados para construir o item, declare o limite e peça o complemento em vez de preencher lacunas por suposição.\n';
  if(selected.length||String(v.details||'').trim()){
   add+='\nMATERIAIS VISUAIS SOLICITADOS PELO PROFESSOR\n';
   add+='Materiais: '+(selected.length?selected.map(k=>visualNames[k]).join('; '):'não especificados')+'.\n';
   add+='Indique em qual questão cada material deve aparecer e forneça legenda e texto alternativo. Para gráficos e tabelas, use exclusivamente dados presentes no contexto; se faltarem dados, pergunte ou deixe campos editáveis. Não invente resultados, números ou fontes. Para imagem ou charge, crie uma descrição/prompt visual independente, inclusivo, sem texto ilegível dentro da imagem e sem reproduzir personagens, marcas ou obras protegidas. Indique uma fonte e licença verificáveis para qualquer imagem encontrada. A proposta não substitui a revisão do professor.\n';
   if(String(v.details||'').trim())add+='Detalhes do professor: '+String(v.details).trim().slice(0,1800)+'\n';
  }
  return text+add;
 };
 function localSource(e){
  const c=qpConfig(e),idx=Number.isInteger(c.bloom[0])?c.bloom[0]:3;
  const selected=[['objective','Objetiva'],['discursive','Discursiva'],['case','Estudo de caso']].find(([k])=>c.counts[k]>0)?.[1]||'Objetiva';
  const type=document.getElementById('dc15LocalQuestionType')?.value||selected;
  const points=Number(document.getElementById('dc15LocalQuestionPoints')?.value||1);
  const v=visualState(e),visuals=Object.keys(visualNames).filter(k=>v[k]).map(k=>visualNames[k]);
  return {type,points,source:[
   'Curso: '+(e.course||'não informado'),'Disciplina: '+(e.discipline||'não informada'),
   'Turma/período: '+(e.period||'não informado'),'Finalidade: '+(e.purpose||'não informada'),
   'Formato: '+type,'Pontuação: '+points,'Nível de Bloom pretendido: '+(levels[idx-1]||'Aplicar'),
   'Dificuldade estimada: '+(c.difficulty||'Média'),
   'Conteúdo trabalhado: '+String(e.content||'').slice(0,900),
   'Objetivos/competências: '+String(e.competencies||'').slice(0,650),
   'Trechos de referência: '+String(dcPDFReference(e).text||e.references||'').slice(0,900),
   'Orientações do professor: '+String(c.notes||'').slice(0,450),
   'Materiais visuais planejados: '+(visuals.join(', ')||'nenhum; não crie números ou figuras')
  ].join('\n')};
 }
 async function generateLocal(){
  const e=exam(),status=$('dc15LocalQuestionStatus'),button=$('dc15GenerateQuestion'),result=$('dc15LocalQuestionResult'),field=$('dc15LocalQuestionJSON');
  if(!e||!status||!button||!result||!field)return;
  if(!String(e.content||'').trim()){status.textContent='Informe os conteúdos trabalhados na etapa Contexto antes de gerar.';$('e_content')?.focus();return;}
  const {type,points,source}=localSource(e),examId=e.id,visuals=visualState(e);
  const request='Elabore uma questão do tipo '+type+' com '+points+' ponto(s). Use o conteúdo, competência, turma e nível cognitivo abaixo. Preencha conteudosNecessarios, abrangenciaConteudo, baseDificuldade, potencialDiscriminativo e baseDiscriminativa conforme suas instruções de sistema. Responda no JSON exigido pelo sistema. Não produza imagem binária; se houver material visual solicitado, descreva seus elementos textuais/dados no campo apropriado.\n'+source+'\nMaterial visual solicitado: '+(Object.keys(visualNames).filter(k=>visuals[k]).map(k=>visualNames[k]).join(', ')||'nenhum');
  const alternate=button.dataset.dc15Alternate==='true';
  if(alternate&&field.value.trim()&&!confirm('O rascunho atual, inclusive suas edições, será substituído somente se a nova geração terminar. Tentar outro modelo?'))return;
  button.disabled=true;status.textContent=alternate?'Tentando outro modelo…':'Preparando a sugestão automática…';
  try{
   const run=window.dc15RunLocalModel;if(typeof run!=='function')throw Error('IA local não disponível nesta versão.');
   const excludeModels=alternate&&window.dc15LastAIModel?[window.dc15LastAIModel]:[];
   const output=await run('Questão para avaliação',request,s=>{if(status.isConnected)status.textContent=s;},{excludeModels});
   if(!status.isConnected||exam()?.id!==examId)return;
   let normalized=output;try{const data=JSON.parse(output);if(data?.questoes?.length===1){data.questoes[0].provedorIA=window.dc15LastAIProvider==='groq'?'Groq':window.dc15LastAIProvider==='vercel-ai-gateway'?'Vercel AI Gateway':window.dc15LastAIProvider||'IA local';data.questoes[0].modeloIA=window.dc15LastAIModel||'modelo não identificado';}normalized=JSON.stringify(data,null,2);}catch{}field.value=normalized;result.hidden=false;previewDraft(field.value);button.dataset.dc15Alternate='true';button.textContent='Gerar alternativa com outro modelo';status.textContent='Rascunho de '+(window.dc15LastAIProvider==='groq'?'Groq · ':window.dc15LastAIProvider==='vercel-ai-gateway'?'Vercel AI Gateway · ':'')+(window.dc15LastAIModel||'modelo automático')+'. Confira a prévia, edite se necessário e valide antes de acrescentar.';
  }catch(err){if(status.isConnected)status.textContent=(alternate?'Alternativa indisponível: ':'IA automática indisponível: ')+String(err?.message||'erro').slice(0,180)+'. O rascunho atual foi preservado; o prompt externo continua disponível.';}
  finally{button.disabled=false;}
 }
 function addLocalQuestion(){
  const e=exam(),raw=$('dc15LocalQuestionJSON')?.value||'';
  try{
   const rows=DC15Bank.parseBatch(raw,e);
   if(rows.length!==1||!rows[0].q||rows[0].error)throw Error(rows[0]?.error||'O rascunho precisa conter exatamente uma questão válida.');
   if(rows[0].duplicate)throw Error('Uma questão igual já existe nesta avaliação.');
   DC15Bank.append([rows[0].q]);step=1;render();toast('Questão acrescentada ao banco como rascunho. Faça a revisão pedagógica e psicométrica.');
  }catch(err){$('dc15LocalQuestionStatus').textContent=String(err?.message||'Revise o JSON antes de acrescentar.');}
 }
 document.addEventListener('input',ev=>{
  const e=exam();if(!e)return;
  if(ev.target.id==='dc15LocalQuestionJSON')previewDraft(ev.target.value);
  if(ev.target.matches?.('[data-dc15-visual]')){visualState(e)[ev.target.dataset.dc15Visual]=ev.target.checked;persist();}
  if(ev.target.id==='dc15VisualDetails'){visualState(e).details=ev.target.value.slice(0,1800);persist();}
 });
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest?.('button');if(!b)return;
  if(b.id==='dc15GenerateQuestion'){generateLocal();return;}
  if(b.id==='dc15AddLocalQuestion'){addLocalQuestion();return;}
  if(b.id==='dc15CopyQuestionJSON'){copyText($('dc15LocalQuestionJSON')?.value||'');return;}
  if(b.dataset.dc15VisualTool==='chart'){openChart();return;}
  if(b.dataset.dc15VisualTool==='search'){openImageSearch();return;}
  if(b.dataset.dc15VisualTool==='find'){searchImages();return;}
  if(b.dataset.dc15VisualUse){await useImage(b.dataset.dc15VisualUse);return;}
 });
 function safeHttps(value,host){
  try{const u=new URL(value);return u.protocol==='https:'&&u.hostname===host?u.href:'';}catch{return '';}
 }
 function cleanMeta(value){
  if(!value)return '';
  const d=new DOMParser().parseFromString(String(value.value||value),'text/html');
  return String(d.body.textContent||'').replace(/\s+/g,' ').trim().slice(0,240);
 }
 function openImageSearch(){
  modal('Buscar imagem ou charge reutilizável','<p>A pesquisa consulta imagens do Wikimedia Commons. Cada arquivo tem sua própria licença; confira a ficha, o autor e as condições antes de usar. Charges podem incluir conteúdo sensível: revise a adequação à turma.</p><div class="grid"><div class="field"><label for="dc15VisualQuestion">Número da questão</label><input id="dc15VisualQuestion" type="number" min="1" max="999" value="1"></div><div class="field"><label for="dc15ImageQuery">Buscar por tema</label><input id="dc15ImageQuery" type="search" maxlength="160" placeholder="Ex.: comunicação não verbal, experimento de memória"></div></div><div class="actions"><button type="button" class="primary" data-dc15-visual-tool="find">Buscar imagens</button></div><p id="dc15ImageStatus" role="status"></p><div id="dc15ImageResults"></div>');
 }
 async function searchImages(){
  const q=$('dc15ImageQuery')?.value.trim(),status=$('dc15ImageStatus'),out=$('dc15ImageResults');
  if(!q){status.textContent='Digite um tema para pesquisar.';return;}
  status.textContent='Consultando Wikimedia Commons…';out.replaceChildren();imageHits.clear();
  try{
   const params=new URLSearchParams({action:'query',generator:'search',gsrsearch:q,gsrnamespace:'6',gsrlimit:'8',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'640',format:'json',origin:'*'});
   const response=await fetch('https://commons.wikimedia.org/w/api.php?'+params.toString(),{headers:{Accept:'application/json'}});
   if(!response.ok)throw Error('A pesquisa está indisponível ('+response.status+').');
   const data=await response.json(),pages=Object.values(data.query?.pages||{});
   const items=pages.map(p=>{const info=p.imageinfo?.[0]||{},meta=info.extmetadata||{};return{id:String(p.pageid),title:String(p.title||''),thumb:safeHttps(info.thumburl||info.url,'upload.wikimedia.org'),page:safeHttps(info.descriptionurl,'commons.wikimedia.org'),artist:cleanMeta(meta.Artist),license:cleanMeta(meta.LicenseShortName)};}).filter(x=>x.thumb&&x.page);
   for(const item of items)imageHits.set(item.id,item);
   if(!items.length){status.textContent='Nenhuma imagem com endereço seguro foi encontrada. Anexe uma imagem local ou tente outros termos.';return;}
   status.textContent=items.length+' resultado(s). Confira a licença e a fonte.';
   out.innerHTML=items.map(x=>'<article class="item"><img src="'+esc(x.thumb)+'" alt="Prévia de '+esc(x.title)+'" loading="lazy" style="max-width:220px;max-height:150px;object-fit:contain"><p><strong>'+esc(x.title)+'</strong></p><p>Autor: '+esc(x.artist||'não identificado')+' · Licença: '+esc(x.license||'confira a ficha original')+'</p><p><a href="'+esc(x.page)+'" target="_blank" rel="noopener noreferrer">Abrir ficha e condições de uso</a></p><button type="button" data-dc15-visual-use="'+esc(x.id)+'">Anexar à questão</button></article>').join('');
  }catch(err){if(status?.isConnected)status.textContent='Não foi possível pesquisar: '+String(err?.message||'erro')+'. Use anexo local ou o prompt externo.';}
 }
 function visualTarget(){
  const e=exam(),p=dcProof(e),num=Number($('dc15VisualQuestion')?.value);
  if(!Number.isInteger(num)||num<1||num>999)throw Error('Informe o número da questão.');
  if(p.sourceMode==='bank'&&(!e.items[num-1]||num>e.items.length))throw Error('Esse número não corresponde a uma questão cadastrada.');
  if(p.sourceMode==='text'&&!dcProLines(p.body).items.some(x=>x.num===num))throw Error('Identifique a questão no texto antes de anexar o material.');
  return {e,p,num};
 }
 function openChart(){
  const p=dcProof(),count=p.sourceMode==='bank'?exam().items.length:dcProLines(p.body).items.length;
  modal('Criar gráfico para uma questão','<p>Informe uma categoria e um número em cada linha. O gráfico usa somente os dados digitados e será anexado como imagem à prova.</p><div class="grid"><div class="field"><label for="dc15VisualQuestion">Número da questão</label><input id="dc15VisualQuestion" type="number" min="1" max="999" value="1"></div><div class="field"><label for="dc15ChartType">Tipo de gráfico</label><select id="dc15ChartType"><option value="bar">Barras</option><option value="line">Linhas</option></select></div></div><div class="field"><label for="dc15ChartTitle">Título do gráfico</label><input id="dc15ChartTitle" maxlength="160"></div><div class="field"><label for="dc15ChartData">Dados (categoria; valor), um por linha</label><textarea id="dc15ChartData" rows="7" placeholder="Grupo A; 12\nGrupo B; 18\nGrupo C; 9"></textarea></div><div class="field"><label for="dc15ChartAlt">Descrição acessível</label><input id="dc15ChartAlt" maxlength="260" placeholder="Descreva o que o gráfico compara e os principais valores."></div><div class="actions"><button type="button" class="primary" data-dc15-visual-tool="chart-create">Gerar prévia e anexar</button></div><p id="dc15ChartStatus" role="status"></p><div id="dc15ChartPreview"></div>');
  const create=$('dcModalBody').querySelector('[data-dc15-visual-tool="chart-create"]');
  create.addEventListener('click',createChart);
 }
 function parseChart(raw){
  const rows=String(raw||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>{const delimiter=x.includes(';')?';':x.includes('\t')?'\t':',';const parts=x.split(delimiter);return [parts.slice(0,-1).join(' ').trim(),Number(parts.at(-1)?.trim().replace(',','.'))];});
  if(rows.length<2||rows.length>12||rows.some(([label,val])=>!label||!Number.isFinite(val)||Math.abs(val)>1e9))throw Error('Informe de 2 a 12 categorias, cada uma com nome e número válido.');
  return rows;
 }
 function chartSvg(title,type,rows){
  const W=820,H=470,L=92,R=30,T=70,B=90,plotW=W-L-R,plotH=H-T-B,max=Math.max(1,...rows.map(x=>x[1])),min=Math.min(0,...rows.map(x=>x[1])),span=Math.max(1,max-min);
  const escXml=x=>esc(String(x)).replace(/&#39;/g,'&apos;');
  let parts=['<svg xmlns="http://www.w3.org/2000/svg" width="820" height="470" viewBox="0 0 820 470"><rect width="100%" height="100%" fill="#fff"/><text x="410" y="38" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="700" fill="#203650">'+escXml(title||'Gráfico da questão')+'</text>'];
  for(let i=0;i<=4;i++){const y=T+plotH*i/4,val=max-span*i/4;parts.push('<line x1="'+L+'" y1="'+y+'" x2="'+(W-R)+'" y2="'+y+'" stroke="#d8e1ea"/><text x="'+(L-10)+'" y="'+(y+5)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="12" fill="#40566b">'+Number(val.toFixed(2))+'</text>');}
  const color='#1b68a8';
  if(type==='bar'){
   const cell=plotW/rows.length,bw=Math.min(62,cell*.62),zero=T+plotH*(max/span);
   rows.forEach(([label,val],i)=>{const h=Math.abs(val)/span*plotH,x=L+i*cell+(cell-bw)/2,y=val>=0?zero-h:zero;parts.push('<rect x="'+x+'" y="'+y+'" width="'+bw+'" height="'+h+'" fill="'+color+'"/><text x="'+(x+bw/2)+'" y="'+Math.max(T+15,y-7)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" fill="#203650">'+val+'</text><text x="'+(L+i*cell+cell/2)+'" y="'+(T+plotH+27)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" fill="#203650">'+escXml(label.slice(0,22))+'</text>');});
  }else{
   const pts=rows.map(([label,val],i)=>({x:L+(rows.length===1?plotW/2:i*plotW/(rows.length-1)),y:T+plotH-(val-min)/span*plotH,label,val}));
   parts.push('<polyline fill="none" stroke="'+color+'" stroke-width="4" points="'+pts.map(p=>p.x+','+p.y).join(' ')+'"/>');
   pts.forEach(p=>parts.push('<circle cx="'+p.x+'" cy="'+p.y+'" r="6" fill="'+color+'"/><text x="'+p.x+'" y="'+(p.y-11)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" fill="#203650">'+p.val+'</text><text x="'+p.x+'" y="'+(T+plotH+27)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" fill="#203650">'+escXml(p.label.slice(0,22))+'</text>'));
  }
  parts.push('</svg>');return parts.join('');
 }
 async function pngFromSvg(svg){
  const blob=new Blob([svg],{type:'image/svg+xml'}),url=URL.createObjectURL(blob);
  try{
   const im=await new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=()=>no(Error('Não consegui renderizar o gráfico.'));img.src=url;});
   const canvas=document.createElement('canvas');canvas.width=820;canvas.height=470;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível neste navegador.');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,820,470);ctx.drawImage(im,0,0);return canvas.toDataURL('image/png');
  }finally{URL.revokeObjectURL(url);}
 }
 async function createChart(){
  const status=$('dc15ChartStatus');
  try{
   const {e,p,num}=visualTarget(),rows=parseChart($('dc15ChartData').value),title=$('dc15ChartTitle').value.trim(),alt=$('dc15ChartAlt').value.trim();
   if(!alt)throw Error('Escreva uma descrição acessível para o gráfico.');
   status.textContent='Gerando gráfico…';
   const url=await pngFromSvg(chartSvg(title,$('dc15ChartType').value,rows));
   if(url.length>500000)throw Error('A imagem gerada ultrapassa o limite do sistema.');
   const item={id:uid(),q:num,scope:p.sourceMode,itemId:p.sourceMode==='bank'?e.items[num-1].id:'',type:'image',url,alt,caption:title||'Gráfico da questão '+num,source:'Gráfico criado no Docente Conectado com os dados informados pelo professor.'};
   const all=dcAssets(e);if(all.length>=16||JSON.stringify([...all,item]).length>dcAssetBudget)throw Error('Limite de imagens e tabelas da avaliação atingido.');
   e.paperAssets=[...all,item];persist();status.textContent='Gráfico anexado à questão '+num+'.';$('dc15ChartPreview').innerHTML='<img alt="'+esc(alt)+'" style="max-width:100%;height:auto" src="'+url+'">';toast('Gráfico anexado. Confira na prévia da prova.');
  }catch(err){if(status?.isConnected)status.textContent=String(err?.message||'Não foi possível criar o gráfico.');}
 }
 async function useImage(id){
  const item=imageHits.get(id);if(!item)return;
  const status=$('dc15ImageStatus');status.textContent='Preparando imagem e crédito…';
  try{
   const {e,p,num}=visualTarget(),res=await fetch(item.thumb,{mode:'cors'});if(!res.ok)throw Error('A imagem não pôde ser baixada. Abra a ficha e anexe o arquivo manualmente.');
   const blob=await res.blob();if(!/^image\/(?:png|jpeg|webp)$/i.test(blob.type))throw Error('Formato de imagem não aceito. Baixe como PNG ou JPEG e anexe localmente.');
   if(blob.size>8*1024*1024)throw Error('Arquivo de imagem muito grande.');
   const original=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('Falha ao ler a imagem.'));reader.readAsDataURL(blob);});
   const photo=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('O arquivo de imagem não abriu.'));im.src=original;});
   const scale=Math.min(1,900/photo.naturalWidth,900/photo.naturalHeight),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(photo.naturalWidth*scale));canvas.height=Math.max(1,Math.round(photo.naturalHeight*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível.');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(photo,0,0,canvas.width,canvas.height);
   let url=canvas.toDataURL('image/jpeg',0.82);if(url.length>500000)url=canvas.toDataURL('image/jpeg',0.64);if(url.length>500000)throw Error('Imagem acima do limite após compactação.');
   const license=item.license||'não identificada; conferir na ficha';
   const credit='Autor: '+(item.artist||'não identificado').slice(0,27)+' · licença: '+license.slice(0,24)+' · Wikimedia Commons: '+item.page.slice(0,145);
   const asset={id:uid(),q:num,scope:p.sourceMode,itemId:p.sourceMode==='bank'?e.items[num-1].id:'',type:'image',url,alt:item.title.slice(0,260),caption:item.title.slice(0,220),source:credit.slice(0,220)};
   const all=dcAssets(e);if(all.length>=16||JSON.stringify([...all,asset]).length>dcAssetBudget)throw Error('Limite de materiais visuais da avaliação atingido.');
   e.paperAssets=[...all,asset];persist();status.textContent='Imagem anexada com crédito. Confirme a licença na ficha original.';toast('Imagem anexada à questão '+num+'.');
  }catch(err){if(status?.isConnected)status.textContent=String(err?.message||'Não foi possível anexar a imagem.');}
 }
 function addVisualTools(){
  const host=$('paperContentV14');if(!host||host.querySelector('#dc15ProofVisualTools'))return;
  const form=host.querySelector('#assetQ')?.closest('.card')||host;
  const section=document.createElement('section');section.id='dc15ProofVisualTools';section.className='card';
  section.innerHTML='<h3>Gráficos, tabelas, imagens e charges</h3><p>Crie um gráfico com os próprios dados, pesquise uma imagem de licença aberta ou use os campos de tabela e anexo local abaixo. O material será posicionado na questão escolhida.</p><div class="actions"><button type="button" data-dc15-visual-tool="chart">Criar gráfico de barras ou linhas</button><button type="button" data-dc15-visual-tool="search">Buscar imagem ou charge reutilizável</button></div>';
  form.prepend(section);
  const table=$('assetTable');if(table){const hint=document.createElement('small');hint.textContent='Para montar uma tabela, cole linhas e colunas separadas por tabulação (por exemplo, direto do Excel) e escolha “Adicionar tabela”.';table.insertAdjacentElement('afterend',hint);}
 }
 const oldProofOpen=dcProofOpen;
 dcProofOpen=function(){const r=oldProofOpen.apply(this,arguments);addVisualTools();return r;};
 if(window.DC_TEST)Object.assign(window.DC_TEST,{dc15VisualPrompt:(e)=>{const v=e.questionVisuals||{};return Object.keys(visualNames).filter(k=>v[k]);},dc15ChartRows:parseChart,dc15ChartSvg:chartSvg,dc15LocalSource:localSource});
 render();
})();

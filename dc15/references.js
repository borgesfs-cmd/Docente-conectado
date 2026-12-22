/* Reference catalogue: official links and original teaching summaries, no remote auto-loading. */
(() => {
 const source={
  ia:{title:'Diretrizes para a Utilização da Inteligência Artificial na Educação Brasileira',version:'Resolução CNE/CP nº 1, de 11/11/2026 (DOU de 12/11/2026)',locator:'Arts. 10, 13, 14, 15, 27, 38, 40 e 41',url:'https://mecnormas.mec.gov.br/pesquisa/detalhar/15979',summary:'O professor revisa, valida e responde pelo conteúdo; o uso de IA é informado aos estudantes; dados pessoais são protegidos. A IA não atribui nota sem correção humana.'},
  regimento:{title:'Regimento Geral da PUC Goiás',version:'Resolução nº 006/2017-COU',locator:'Arts. 125–129, especialmente 126 e 128',url:'https://www.pucgoias.edu.br/wp-content/uploads/2021/04/regimento-geral-23-2.pdf',summary:'Use para conferir os elementos do plano e a organização das avaliações no semestre. O mínimo de quatro avaliações não é uma quantidade de questões por prova.'},
  dcn:{title:'Diretrizes Curriculares Nacionais de Psicologia',version:'Resolução CNE/CES nº 1, de 11/10/2023',locator:'Arts. 2º, 5º, 6º e 8º',url:'https://portal.mec.gov.br/docman/outubro-2023-pdf/252621-rces001-23/file',summary:'Relacione objetivos, conteúdos e evidências de aprendizagem ao perfil formativo e às competências de Psicologia. Não aplique estas DCNs a outro curso.'},
  pdi:{title:'Plano de Desenvolvimento Institucional da PUC Goiás',version:'PDI 2022–2026 • revisão de fevereiro de 2023',locator:'Seção II: Projeto Pedagógico Institucional e políticas de graduação',url:'https://www.pucgoias.edu.br/wp-content/uploads/2023/03/PDI_2022_2026.pdf',summary:'Referência institucional para ensino de graduação, práticas pedagógicas e extensão no período indicado. Não substitui o PPC. O PDI não é aplicado automaticamente ao planejamento de 2027.'},
  inep:{title:'Guia de Elaboração e Revisão de Itens do Inep',version:'BNI/Enade • 3ª edição • 2026',locator:'Seção 3: preparação e revisão dos itens',url:'https://download.inep.gov.br/bni/enade/guia_de_elaboracao_revisao_de_itens_v1.pdf',summary:'Use como orientação técnica para conferir alinhamento à habilidade, clareza do comando, chave de resposta e plausibilidade das alternativas. Não é regra regimental da prova local.'}
 };
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function cards(course,includePdi=false){
  const applicable=/\bpsicologia\b/i.test(course||'');
  const selected=[source.ia,source.regimento,...(applicable?[source.dcn]:[]),source.inep,...(includePdi?[source.pdi]:[])];
  return '<section class="dc15-source-library" aria-label="Base de referências oficiais"><h3>Base de referências oficiais</h3><p class="muted">Orientações incorporadas ao sistema. Os PDFs completos abrem nas páginas das instituições. Confira a norma e o PPC aplicáveis à turma.</p><ul>'+selected.map(r=>'<li><p><strong>'+escape(r.title)+'</strong><br><small>'+escape(r.version)+' · '+escape(r.locator)+'</small><br>'+escape(r.summary)+'<br><a href="'+escape(r.url)+'" target="_blank" rel="noopener noreferrer">Consultar fonte oficial</a></p></li>').join('')+'</ul></section>';
 }
 if(typeof views!=='undefined'&&typeof current==='function'){
  const prior=views.referencias;
  views.referencias=function(){return '<div class="panel">'+cards(current()?.course||'Psicologia',true)+'</div>'+prior();};
  if(typeof render==='function')render();
 }
 if(typeof dcGuidanceDetailsHTML==='function'){
  const prior=dcGuidanceDetailsHTML,oldReg=DC_GUIDANCE_SOURCES.regimento.url;
  DC_GUIDANCE_SOURCES.regimento.url=source.regimento.url;
  dcGuidanceDetailsHTML=function(course){
   let resolved=course;
   if(resolved===undefined){if(dcActiveModule==='questions')resolved=exam()?.course;else {try{resolved=document.getElementById('planFrame').contentWindow.current()?.course;}catch{}}}
   return cards(resolved||'Psicologia',dcActiveModule==='plans')+prior.call(this,resolved);
  };
  if(window.DCGuide)window.DCGuide.detailsHTML=dcGuidanceDetailsHTML;
  const beforePrompt=qpBuildPrompt, beforeSignature=qpSignature;
  qpBuildPrompt=function(e=exam()){
   const p=beforePrompt.call(this,e).split(oldReg).join(source.regimento.url);
   return p+'\n\nREVISÃO DE ITENS — REFERÊNCIA TÉCNICA\nUse o Guia do Inep, BNI/Enade, 3ª edição (2026), seção 3, como orientação de qualidade: confira alinhamento à habilidade, clareza do comando, resposta correta e plausibilidade das demais alternativas, quando houver. Não trate o formato do Enade como exigência institucional. Guia oficial: '+source.inep.url;
  };
  qpSignature=function(e=exam()){return JSON.stringify([beforeSignature.call(this,e),'referencias-oficiais-v1']);};
  if(window.DC_TEST)Object.assign(window.DC_TEST,{qpBuildPrompt,qpSignature});
  render();
 }
})();

/* Resolução CNE/CP nº 1/2026: aviso de abertura, declaração de uso e registro. */
(() => {
 'use strict';
 const URL_='https://mecnormas.mec.gov.br/pesquisa/detalhar/15979',NAME='Resolução CNE/CP nº 1, de 11 de novembro de 2026';
 const REF='Resolução CNE/CP nº 1/2026, arts. 13 e 14';
 const link='<a href="'+URL_+'" target="_blank" rel="noopener noreferrer">'+NAME+'</a>';
 const rules=module=>[
  ['Você decide e responde pelo conteúdo.','A IA apoia, mas não substitui o professor nem assume a responsabilidade pedagógica (art. 14).'],
  module==='questions'?['Revise e valide cada questão.','Processos de avaliação exigem supervisão e validação humanas (art. 14, § 1º). O sistema só libera a prova depois da sua conferência.']:['Revise cada proposta antes de aplicar.','Verificar e adequar o conteúdo aos objetivos de aprendizagem cabe ao autor do plano (art. 14, § 2º).'],
  ['Informe o uso de IA aos estudantes.','O uso deve ser comunicado com clareza (arts. 13 e 14, § 2º). '+(module==='questions'?'A prova traz essa informação quando houver questão feita com IA.':'O plano recebe essa informação quando você aplica uma proposta da IA.')],
  module==='questions'?['A IA não corrige nem dá nota.','É vedado atribuir nota a respostas dissertativas só por IA (art. 41, IX) ou punir com base apenas em detector de IA (art. 41, X). Este sistema não faz nenhuma das duas coisas.']:['Combine as regras com a turma.','Diga em cada atividade o que é permitido, o que não é e como o estudante declara o uso (art. 10).'],
  ['Proteja dados e obras.','Não envie nomes, dados de estudantes, prontuários ou casos identificáveis (art. 10, § 2º). Conteúdos de professores e estudantes não podem treinar IA de terceiros sem autorização específica (art. 15).']
 ];
 const box=module=>'<section class="dc15-ai-law" aria-labelledby="dc15AiLawTitle"><h3 id="dc15AiLawTitle">Uso de inteligência artificial: regra nacional em vigor</h3><p>A '+link+' vale para todos os níveis de ensino desde 12/11/2026. As instituições têm 12 meses para se adequar, mas as proibições já valem (arts. 46 e 47).</p><ul>'+rules(module).map(([a,b])=>'<li><strong>'+a+'</strong> '+b+'</li>').join('')+'</ul><p class="muted">Confira também a política de IA da PUC Goiás (art. 27). Este resumo não substitui a leitura da norma, e o sistema não certifica conformidade.</p></section>';
 const css=document.createElement('style');css.textContent='.dc15-ai-law{border:2px solid #b45309;background:#fff8eb;border-radius:14px;padding:14px 18px;margin:14px 0;color:#3b2506}.dc15-ai-law h3{margin:0 0 6px;color:#7c3a04}.dc15-ai-law ul{margin:8px 0;padding-left:20px}.dc15-ai-law li{margin:6px 0}.dc15-ai-law .muted{font-size:.88rem;color:#6b4a1f;margin-bottom:0}';document.head.append(css);
 const welcome=dcWelcomeHTML;
 dcWelcomeHTML=function(module){const html=welcome(module),i=html.indexOf('</h2>');return (i<0?box(module)+html:html.slice(0,i+5)+box(module)+html.slice(i+5)).replace('Li as orientações sobre armazenamento local','Li as orientações sobre uso de inteligência artificial, armazenamento local');};
 const show=dcShowWelcome;
 dcShowWelcome=function(...a){const r=show(...a);const h=document.querySelector('#dcWelcomeModal[open] h2');if(h){h.tabIndex=-1;h.style.outline='none';h.focus();const d=$('dcWelcomeModal');d.scrollTop=0;for(const x of d.querySelectorAll('*'))if(x.scrollTop)x.scrollTop=0;}return r;};
 const details=dcGuidanceDetailsHTML;
 dcGuidanceDetailsHTML=function(course){return box(dcActiveModule==='questions'?'questions':'plans')+details.call(this,course);};
 if(window.DCGuide){window.DCGuide.detailsHTML=dcGuidanceDetailsHTML;window.DCGuide.welcomeHTML=dcWelcomeHTML;window.DCGuide.showWelcome=dcShowWelcome;}
 const notice='Questões elaboradas com apoio de inteligência artificial e revisadas pelo professor responsável ('+REF+').';
 function used(e,p){if(p.aiNotice==='nao')return [];if(p.sourceMode==='bank')return e.items.map((q,i)=>q.aiProvider?i+1:0).filter(Boolean);return p.aiNotice==='sim'?[0]:[];}
 const own='Prova elaborada pelo professor responsável, sem uso de inteligência artificial. O sistema Docente Conectado foi usado somente para a diagramação.';
 function declaration(e,p){
  if(p.sourceMode==='text'&&p.aiNotice==='professor')return own;
  const n=used(e,p);if(!n.length)return '';if(p.sourceMode!=='bank'||n.length===e.items.length)return notice;
  const list=n.length===1?'A questão '+n[0]+' foi elaborada':'As questões '+n.slice(0,-1).join(', ')+' e '+n.at(-1)+' foram elaboradas';
  return list+' com apoio de inteligência artificial e revisada'+(n.length===1?'':'s')+' pelo professor responsável ('+REF+').';
 }
 function registry(e,p){
  const xs=e.items.map((q,i)=>({q,i})).filter(x=>x.q.aiProvider);if(p.sourceMode!=='bank'||!xs.length)return '';
  return '<section class="paper-key exam-item"><h2>Registro de uso de inteligência artificial</h2><p class="paper-copy">Finalidade: apoio à elaboração de questões. Base: '+REF+' e 38, § 2º.</p>'+xs.map(({q,i})=>'<p class="paper-copy">Questão '+(i+1)+': '+esc([q.aiProvider,q.aiModel].filter(Boolean).join(' · '))+'. Conferência do professor: '+(criteria.every(([k])=>q.checks?.[k])?'concluída':'pendente')+'.</p>').join('')+'</section>';
 }
 window.DC15Policy=Object.freeze({box,declaration,registry,url:URL_,name:NAME,ref:REF});
 dcShowWelcome(dcActiveModule);
})();

'use strict';
(function(){
 const pane=document.getElementById('questions'),action=$('dcOpenPaper'),fresh=$('newExam'),saved=$('examSelect');if(!pane||!action||!fresh||!saved)return;
 const holder=saved.closest('.row'),line=holder.parentElement,oldActions=action.parentElement;
 if(!holder||!line||!oldActions)return;
 const groups=document.createElement('div');groups.className='dc15-question-top';
 groups.innerHTML='<div class="dc15-question-import"><strong>Já tem uma prova pronta?</strong><p>Use seu arquivo ou texto para o modelo institucional. O sistema não reescreve as questões.</p></div><p class="dc15-current-exam"><strong>Em edição:</strong> <span id="dc15_current_exam"></span></p>';
 action.textContent='Importar prova para o modelo institucional';action.classList.add('dc15-import-main');
 groups.querySelector('.dc15-question-import').append(action);
 const details=document.createElement('details');details.className='dc15-exam-manage';details.innerHTML='<summary>Gerenciar avaliações</summary><div class="row"></div>';
 fresh.textContent='Criar avaliação em branco';fresh.setAttribute('aria-label','Criar avaliação em branco');
 const label=holder.querySelector('label[for=examSelect]');if(label)label.textContent='Avaliações salvas';
 details.querySelector('.row').append(holder,fresh);groups.append(details);line.replaceWith(groups);
 const intro=pane.querySelector('.qwrap > .row h2 + p');if(intro)intro.textContent='Prepare questões para revisão ou coloque uma prova que você já tem no modelo institucional.';
 const style=document.createElement('style');style.textContent=`
 .dc15-question-top{margin:0 0 12px}
 .dc15-question-import{display:flex;align-items:center;gap:5px 15px;flex-wrap:wrap;padding:14px 16px;border:1px solid #bdcfe0;border-radius:14px;background:#f5faff;color:#15385c;margin-bottom:10px}
 .dc15-question-import p{flex:1 1 240px;margin:0;font-size:.91rem}.dc15-question-import strong{font-size:1rem}
 .dc15-current-exam{margin:6px 0;font-size:.88rem;color:#465c72}
 .dc15-exam-manage{margin:6px 0 0;padding:6px 0;border:0;background:transparent}
 .dc15-exam-manage>summary{cursor:pointer;width:fit-content;color:#194877;font-weight:700;margin-bottom:4px;font-size:.91rem;padding:6px 0;min-height:38px}
 .dc15-exam-manage > .row{margin:6px 0}
 @media(max-width:600px){.dc15-import-main{width:100%;white-space:normal}.dc15-question-import{padding:11px 12px}.dc15-exam-manage .row{max-width:100%}}
 `;document.head.append(style);
 const pre=render;render=function(){
  pre();
  const h=$('dc15_current_exam'),r=exam();if(h)h.textContent=r?.title&&r.title!=='Novo pedido'?r.title:'Avaliação sem título';
  const area=$('qMain');
  const dup=area?.querySelector('#dcOpenPaperBank');dup?.closest('section.card')?.remove();
  area?.querySelector('.qp-purpose')?.remove();
  const steps=$('steps');for(const [idx,name] of ['Preparar questões','Prompt para IA','Banco e exportação'].entries()){
   const el=steps.querySelector('[data-step="'+idx+'"]');if(!el)continue;const n=el.querySelector('b');el.replaceChildren(...(n?[n]:[]),document.createTextNode(name));
  }
 };
 const start=fresh.onclick;fresh.onclick=function(e){const r=start?.call(this,e);details.open=false;return r;};
 render();
})();

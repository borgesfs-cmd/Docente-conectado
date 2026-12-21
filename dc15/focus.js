'use strict';
const dc15FocusSections=new Set(sections.map(x=>x[0]).filter(x=>!['home','referencias'].includes(x)));
const dc15MoreOpen=new Set();
let dc15JumpHeading=false;
const dc15BaseFocusGo=go;
go=function(name){
 dc15JumpHeading=dc15FocusSections.has(name);
 dc15BaseFocusGo(name);
 if(dc15JumpHeading&&dc15FocusSections.has(tab)){const h=document.querySelector('#main .panel > h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}try{window.frameElement?.scrollIntoView({block:'start',behavior:'instant'});}catch{}}
 dc15JumpHeading=false;
};
const dc15FocusCss=document.createElement('style');
dc15FocusCss.textContent=`
.layout.dc15-plan-focus{display:block;max-width:990px;margin-inline:auto}
.dc15-plan-focus #sidebar,.dc15-plan-focus #support{display:none!important}
.dc15-plan-focus #main{padding:12px clamp(10px,3vw,30px) 34px}
.dc15-plan-focus .panel{padding:clamp(14px,2.6vw,23px);margin-bottom:14px}
.dc15-plan-focus .panel>h2{margin:.25rem 0 .45rem;font-size:clamp(1.25rem,3vw,1.7rem)}
.dc15-plan-focus .panel>h2:focus{outline:0}
.dc15-plan-focus-body > .apphead,.dc15-plan-focus-body > .appnote{display:none!important}
.dc15-focus-save{margin-inline-start:auto;color:#48637b;font-size:.82rem}
.dc15-focus-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px;padding:10px 0;border-bottom:1px solid #d7e1ed}
.dc15-focus-top strong{font-size:.87rem;color:#315371}
.dc15-focus-top button{min-height:40px;background:#e9f2fa;color:#173b60}
.dc15-focus-menu{padding:8px 0 12px;margin:0 0 12px;background:#f4f8fc;border:1px solid #ccdcec;border-radius:12px}
.dc15-focus-menu-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px;padding:8px}
.dc15-focus-menu-grid button{text-align:left;min-height:44px;background:white}
.dc15-focus-menu-grid [aria-current]{border-color:#1e6197;background:#e2effa}
.dc15-plan-focus .formfoot{margin-top:10px;gap:8px}
.dc15-focus-more{margin:14px 0 0;border:1px solid #d7e1ed;border-radius:10px;background:#f7fafd}
.dc15-focus-more summary{padding:12px 14px;cursor:pointer;font-weight:700;color:#1f456b}
.dc15-focus-more .dc15-more-in{padding:4px 14px 10px}
.dc15-more-actions{display:flex;flex-wrap:wrap;gap:6px}
.dc15-focus-more summary:focus-visible,.dc15-focus-top button:focus-visible{outline:2px solid #b07914;outline-offset:2px}
@media(max-width:600px){.dc15-plan-focus #main{padding:8px}.dc15-focus-menu-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dc15-plan-focus .formfoot{flex-wrap:wrap}.dc15-focus-menu-grid button{padding:7px;font-size:.9rem}}
@media print{.dc15-focus-top,.dc15-focus-menu,.dc15-focus-more{display:none!important}}
`;
document.head.append(dc15FocusCss);
const dc15SecondaryControl=/(?:exportPlan\(|startPDFImport\(|copySection\(|openReference|restoreIA\(|insertAssessmentRules\(|dcSelectAllGoals\(|dcDeleteSelectedGoals\(|dcUndoGoalDelete\(|dc15OpenPlanReview\(|loadDemo\(|applyICS\(|copyText\(|attachAssessments\(|dc15ReviewSuggestion\()/;
const dc15SecondaryFields=new Set(['f_prerequisites','f_subclass','f_institution','f_school','f_unit']);
function dc15FocusElement(main){
 const layout=main.closest('.layout'),active=dc15FocusSections.has(tab)&&!!current();
 layout?.classList.toggle('dc15-plan-focus',active);document.body.classList.toggle('dc15-plan-focus-body',active);
 if(!active)return;
 const entries=sections.filter(([id])=>dc15FocusSections.has(id));
 const i=entries.findIndex(([id])=>id===tab), label=entries[i][2];
 const bar=document.createElement('div');bar.className='dc15-focus-top';
 bar.innerHTML='<button id="dc15_plan_menu_toggle" type="button" aria-controls="dc15_plan_menu" aria-expanded="false">Etapas do plano</button><strong>Etapa '+(i+1)+' de '+entries.length+'</strong><span class="dc15-focus-save" role="status"></span>';
 const nav=document.createElement('nav');nav.className='dc15-focus-menu';nav.id='dc15_plan_menu';nav.hidden=true;nav.setAttribute('aria-label','Etapas do Plano de Ensino');
 nav.innerHTML='<div class="dc15-focus-menu-grid">'+sections.map(([id,,label])=>'<button type="button" data-focus-step="'+id+'"'+(id===tab?' aria-current="step"':'')+'>'+esc(label)+'</button>').join('')+'</div>';
 main.prepend(bar,nav);
 const save=document.getElementById('saveStatus'), indicator=bar.querySelector('.dc15-focus-save');if(save&&indicator)indicator.textContent=save.textContent;
 const trigger=bar.querySelector('button');
 trigger.onclick=()=>{nav.hidden=!nav.hidden;trigger.setAttribute('aria-expanded',String(!nav.hidden));if(!nav.hidden)nav.querySelector('[aria-current]')?.focus();};
 nav.onkeydown=e=>{if(e.key==='Escape'){nav.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.focus();}};
 nav.onclick=e=>{const id=e.target.closest?.('[data-focus-step]')?.dataset.focusStep;if(id)go(id);};

 const primary=[...main.children].find(el=>el.matches('.panel')&&el.querySelector(':scope > h2'))||main.querySelector(':scope > .panel');
 if(!primary)return;
 const h=primary.querySelector(':scope > h2');if(h)h.textContent=label;
 const more=document.createElement('details');more.className='dc15-focus-more';more.open=dc15MoreOpen.has(tab);
 const step=tab;more.addEventListener('toggle',()=>{if(more.isConnected){if(more.open)dc15MoreOpen.add(step);else dc15MoreOpen.delete(step);}});
 more.innerHTML='<summary>Mais opções</summary><div class="dc15-more-in"><div class="dc15-more-actions"></div></div>';
 const inner=more.querySelector('.dc15-more-in'), buttons=more.querySelector('.dc15-more-actions');
 for(const el of [...main.querySelectorAll('button')]){
  if(el.closest('.dc15-focus-menu,.dc15-focus-top,.formfoot')||el.closest('.assessment-entry,.assessment-editor,table,details'))continue;
  if(!dc15SecondaryControl.test(el.getAttribute('onclick')||'')&&el.id!=='dc15PlanWordOpen')continue;
  const old=el.parentElement;buttons.append(el);
  if(old?.matches('.actions,.dc-bulk-tools,.row')&&!old.textContent.trim()&&!old.querySelector('input,select,textarea,button'))old.remove();
 }
 if(tab==='id')for(const id of dc15SecondaryFields){const el=document.getElementById(id);if(el&&!el.required){const fld=el.closest('.field');if(fld)inner.append(fld);}}
 const description=primary.querySelector(':scope > p.intro');if(description?.textContent.trim()&&['id','objetivos','conteudo','metodo','apoio','aed','ativas'].includes(tab))inner.prepend(description);
 for(const d of [...primary.querySelectorAll(':scope > details[open]')]){
  const label=d.querySelector(':scope > summary')?.textContent.trim()||'';
  if(/^(Atividades e prazos institucionais|Observação e carga horária|Referências e diretrizes|Bibliografia institucional)/i.test(label))d.open=false;
 }
 const suggestions=main.querySelector(':scope > .dc-suggestion-tools');
 if(suggestions&&suggestions!==primary){
  const quick=[...suggestions.querySelectorAll('button')],compare=buttons.querySelector('[onclick^="dc15ReviewSuggestion"]');
  if(compare){
   const line=document.createElement('div');line.className='actions';line.append(compare);primary.append(line);
  }else if(quick.length){
   const line=document.createElement('div');line.className='actions';for(const b of quick)line.append(b);primary.append(line);
  }
  inner.append(suggestions);
 }
 const helper=main.querySelector('#dc_suggestion_section')?.closest('section');
 if(tab==='id'&&helper&&helper!==primary)inner.append(helper);
 const nonessential=inner.children.length>1||buttons.children.length>0;
 if(nonessential)primary.append(more);
}
const dc15SaveStatus=document.getElementById('saveStatus');if(dc15SaveStatus)new MutationObserver(()=>{const node=document.querySelector('.dc15-focus-save');if(node)node.textContent=dc15SaveStatus.textContent;}).observe(dc15SaveStatus,{childList:true,characterData:true,subtree:true});
const dc15FocusBeforeRender=render;
render=function(){dc15FocusBeforeRender();const main=document.getElementById('main');if(main)dc15FocusElement(main);};
render();

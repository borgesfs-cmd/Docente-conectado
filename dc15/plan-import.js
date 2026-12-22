/* Importação do plano: separa campos impressos na mesma linha e oferece colar o texto quando o PDF não puder ser lido. */
(() => {
 'use strict';
 const LABEL=/\s+(?=(?:c[óo]digo(?: da disciplina)?|nome da disciplina|disciplina|professor(?:a|es)?(?:\(a\))?|docente|curso|semestre|per[íi]odo(?: letivo)?|subturma(?:\(s\)|s)?|turma|turno|cr[ée]ditos|carga hor[áa]ria)\s*:)/giu;
 const HEAD=/^\s*(?:\d+(?:\.\d+)*[.)\s–-]*)?(ementa|objetivos?(?: gerais?| espec[íi]ficos?)?|conte[úu]dos? program[áa]ticos?|metodologias?|avalia[çc][ãa]o|bibliografia b[áa]sica|bibliografia complementar|cronograma)\s*:?\s*$/iu;
 const INLINE=/^\s*(?:\d+(?:\.\d+)*[.)\s–-]*)?([Ee]menta|EMENTA|OBJETIVOS? GERA(?:L|IS)|OBJETIVOS? ESPECÍFICOS?|CONTEÚDO PROGRAMÁTICO|METODOLOGIA|AVALIAÇÃO|BIBLIOGRAFIA BÁSICA|BIBLIOGRAFIA COMPLEMENTAR)\s*:\s*(\S.*)$/u;
 function prepare(text){
  let body=false;const out=[];
  for(const line of String(text??'').replace(/\r/g,'').split('\n')){
   const m=line.match(INLINE);if(m){body=true;out.push(m[1],m[2]);continue;}
   if(HEAD.test(line))body=true;
   if(body)out.push(line);else out.push(...line.replace(/\(a\)(?=\s*:)/gi,'').split(LABEL));
  }
  return out.join('\n');
 }
 const parseBefore=parsePlanText;
 parsePlanText=function(text){
  const v=parseBefore(prepare(text));
  if(v.name){const name=v.name.replace(/^[A-Z]{3}\s?\d{4}\s*[-–—·:]\s*/,'').trim();if(name)v.name=name;}
  return v;
 };
 if(window.PEI_TEST)window.PEI_TEST.parsePlanText=parsePlanText;
 const PASTE='<div class="field"><label for="planPaste">Cole aqui o texto do plano</label><textarea id="planPaste" rows="8" placeholder="Abra o plano, selecione tudo, copie e cole aqui."></textarea></div><p id="planPasteError" role="alert"></p><button class="primary" onclick="DC15PastePlan()">Conferir o texto colado</button>';
 const openBefore=openModal;
 openModal=function(title,html){
  if(title==='Não foi possível importar')html+='<h3>Continuar sem o PDF</h3><p>Se o plano foi digitalizado, as páginas são imagens e não há texto para ler. Abra o plano original no Word ou no sistema da universidade, ou converta o PDF com OCR, e cole o texto abaixo.</p>'+PASTE;
  else if(title==='Começar com um plano em PDF')html+='<details><summary>Prefiro colar o texto do plano</summary><div class="inside">'+PASTE+'</div></details>';
  return openBefore.call(this,title,html);
 };
 window.DC15PastePlan=function(){
  const text=document.getElementById('planPaste').value.trim();
  if(text.replace(/\s/g,'').length<40){document.getElementById('planPasteError').textContent='Cole o texto do plano, com os títulos das seções.';return;}
  if(text.length>1000000){document.getElementById('planPasteError').textContent='O texto excede o limite de 1 milhão de caracteres.';return;}
  const values=parsePlanText(text);if(values.specific&&window.DC15NormalizeImportedSpecific)values.specific=window.DC15NormalizeImportedSpecific(values.specific);
  pdfDraft={name:'Texto colado',text,values};reviewPDF();
 };
})();

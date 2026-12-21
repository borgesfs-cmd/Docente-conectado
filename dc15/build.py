from pathlib import Path
import re,base64,shutil
ROOT=Path(__file__).resolve().parents[1];SRC=ROOT/'docs'; OUT=ROOT/'dist'
def text(path): return path.read_text(encoding='utf-8')
def inject(html,names):
    additions=[]
    for n in names:
        src=text(ROOT/'dc15'/n)
        if re.search(r'</script\s*>',src,re.I): raise ValueError(f'Fechamento inesperado de script em {n}')
        additions.append(f'<script data-dc15="{n}">\n{src}\n</script>\n')
    i=html.lower().rindex('</body>')
    return html[:i]+''.join(additions)+html[i:]
base=text(SRC/'index.html')
# The assessment module must cite the applicable PPC, not the withdrawn 12/11 draft.
revised = [
    ("<p><strong>As questões não são elaboradas nesta interface.</strong> Ela gera um prompt com suas especificações. Copie esse texto para o GPT, anexe os materiais necessários e obtenha as questões no chat.</p>",
     "<p>Você pode <strong>gerar um rascunho de questão com IA nesta interface</strong> e revisá-lo antes de acrescentar ao banco, ou preparar um prompt para usar em uma ferramenta externa. A elaboração automática gera uma questão por vez; a decisão e a versão final permanecem com o professor.</p>"),
    ("if(cls.contains('exam-item')||cls.contains('paper-key'))", "if(cls.contains('exam-item')||cls.contains('paper-key')||cls.contains('exam-analysis')||cls.contains('exam-analysis-item'))"),
    ("if(tag==='H2'){const xs=", "if(tag==='H2'||cls.contains('exam-analysis-item-title')){const xs="),
    ("const item={id:uid(),q,caption:", "const scope=dcProof(e).sourceMode, itemId=scope==='bank'?e.items[q-1]?.id:'';if(scope==='bank'&&!itemId)throw Error('A prova não tem uma questão com esse número.');const item={id:uid(),q,scope,itemId,caption:"),
    ("if(dcAssets(e).some(a=>!num.includes(a.q)))out.push('há imagem ou tabela sem número correspondente');",
     "if(dcAssets(e).some(a=>!a.scope&&!num.includes(a.q)))out.push('há imagem ou tabela sem número correspondente');"),
    ("const meta=[['Data',", "const meta=[['Semestre letivo',window.dc15FormatAcademicTerm?.(p.academicTerm)||''],['Data',"),
    ("teacher?'Avaliação • versão docente':'Avaliação • versão do estudante'",
     "teacher?'Avaliação • versão do professor':'Avaliação'"),
    ("<div class=\"exam-version\">'+(teacher?'Versão docente':'Versão do estudante')+'</div>",
     "'+(teacher?'<div class=\"exam-version\">Versão do professor</div>':'')+'"),
    ("+dcWP(el.querySelector('.exam-version').textContent.toUpperCase(),{kind:'label',bold:true});",
     "+(el.querySelector('.exam-version')?dcWP(el.querySelector('.exam-version').textContent.toUpperCase(),{kind:'label',bold:true}):'');"),
    ("ppc:{title:'Projeto Pedagógico do Curso de Psicologia (2026)',file:'PPC_Psicologia_Bacharelado_2026-11-12.docx',sections:'3.4.16 e 3.14'}",
     "ppc:{title:'Projeto Pedagógico do Curso de Psicologia (versão aplicável à turma)'}"),
    ("Arquivo fornecido: ${DC_GUIDANCE_SOURCES.ppc.file}. Seções 3.4.16 e 3.14.",
     "Confirme a versão do PPC aplicável à matriz e à turma."),
    ("O documento fornecido não é apresentado pelo sistema como automaticamente aprovado ou aplicável a todas as matrizes.",
     "O sistema não confirma automaticamente a aprovação, a vigência ou a aplicabilidade do PPC."),
    ("(2026). <em>Projeto Pedagógico do Curso de Psicologia</em> [Documento fornecido pelo professor; arquivo ${DC_GUIDANCE_SOURCES.ppc.file}, seções ${DC_GUIDANCE_SOURCES.ppc.sections}; aprovação e aplicabilidade a conferir].",
     "<em>Projeto Pedagógico do Curso de Psicologia</em> [Consultar a versão aplicável; confira a aprovação e a vigência]."),
    ("O documento de 2026 fornecido ao projeto aborda alinhamento entre objetivos, competências, metodologias, evidências e feedback nas seções 3.4.16 e 3.14; sua identificação não comprova aprovação nem aplicabilidade a todas as matrizes. Não presumir equivalência com o PPC da matriz de 2023.",
     "Use os trechos pertinentes da versão devidamente confirmada pelo professor. Não presumir equivalência entre PPCs de matrizes diferentes."),
    ("PPC fornecido — PPC_Psicologia_Bacharelado_2026-11-12.docx (confirmar versão e anexar trechos necessários ao chat).",
     "PPC aplicável à turma — confirmar a versão e anexar somente os trechos necessários ao chat."),
    ("JSON.stringify([dcGuidanceSignature(e),DC_GUIDANCE_VERSION])",
     "JSON.stringify([dcGuidanceSignature(e),DC_GUIDANCE_VERSION,'ppc-references-v2'])"),
]
for before, after in revised:
    if before in base:
        base=base.replace(before,after,1)
if '2026-11-12.docx' in base or '3.4.16 e 3.14' in base:
    raise ValueError('A referência retirada ao PPC ainda aparece no HTML de produção.')

pattern=r'(<script id="planSource" type="application/octet-stream">)([^<]+)(</script>)'
def plan(m):
    decoded=base64.b64decode(m[2],validate=True).decode('utf-8')
    decoded=decoded.replace('As verificações são locais; não há IA conectada nem aprovação institucional automática.', 'Os registros ficam no navegador. Revise o documento antes de aplicar; o sistema não aprova planos automaticamente.')
    decoded=decoded.replace("field('Créditos','credits','Dado de referência. O protótipo não converte créditos automaticamente.','number')", "field('Créditos','credits','Informe a quantidade indicada para a disciplina: valores comuns são 03, 04 e 06. Estágios obrigatórios e disciplinas de licenciatura podem ter outra quantidade; confira o código na matriz curricular correspondente.','number')")
    decoded=decoded.replace("field('Carga horária oficial em horas de 60 minutos','targetHours','Informe após conferir a unidade no documento oficial. Aulas e horas são calculadas separadamente.','number')", "field('Carga horária oficial em horas de 60 minutos','targetHours','Informe a carga horária oficial da matriz da turma. Como referência frequente: 03 créditos = 45h, 04 = 60h e 06 = 90h. Para estágios obrigatórios e formação de professores, confira os créditos e a carga horária da matriz aplicável; os dados de estágio variam. Aulas e horas são calculadas separadamente.','number')")
    aed_helper="""function aedEstimate(p){const target=Number(p.targetHours)||0,session=Number(p.lessons||0)*Number(p.minutes||0)/60,scheduled=p.schedule.reduce((sum,r)=>sum+Number(r.lessons||0)*Number(p.minutes||0)/60,0);if(!target||!session)return hint('Para estimar AED, informe a carga horária oficial e a duração das aulas na Identificação; depois gere o cronograma com o calendário da turma.');if(!p.schedule.length)return hint('Gere primeiro o cronograma com o calendário acadêmico. A estimativa depende dos encontros regulares que realmente cabem no período.');const missing=Math.max(0,target-scheduled),count=Math.ceil(missing/session-1e-9);return hint('<strong>Estimativa de AED pela carga horária:</strong> carga oficial '+fmt(target)+'h; encontros regulares no cronograma '+fmt(scheduled)+'h; saldo a complementar '+fmt(missing)+'h. Considerando '+fmt(session)+'h por encontro, a estimativa é de '+count+' encontro(s) de AED. '+(count?'Use o saldo para planejar atividades com duração total equivalente; revise o número e a pertinência pedagógica.':'O cronograma já alcança a carga horária informada; não há saldo estimado para AED. Confirme possíveis componentes externos sem dupla contagem.')+'<br><small>Referência ilustrativa: 4 créditos/60h com encontros de 2h = 30 encontros; 6 créditos/90h com encontros de 2h = 45. A carga horária oficial, a duração e a forma de registro variam por disciplina e devem ser conferidas pelo professor.</small>')}"""
    anchor="views.aed=()=>{const ext=current().extension;return panel("
    if decoded.count(anchor)<1: raise ValueError('Não foi possível identificar a seção de AED')
    decoded=decoded.replace(anchor,aed_helper+'\n'+anchor,1)
    anchor2 = """${hint('A pontuação deverá corresponder a uma avaliação cadastrada em N1 ou N2, evitando dupla contagem.')}${checklistFor('aed')}"""
    if anchor2 not in decoded: raise ValueError('Não foi possível inserir estimativa no campo AED')
    decoded=decoded.replace(anchor2,"${aedEstimate(p)}"+anchor2,1)
    inner=inject(decoded,['calendar.js','pedagogy.js','imports-plan.js','focus.js','dialog-viewport-plan.js','references.js'])
    return m[1]+base64.b64encode(inner.encode()).decode()+m[3]
html,n=re.subn(pattern,plan,base)
if n!=1: raise ValueError('Esperado um único módulo de planos')
html=inject(html,['model.js','bank.js','imports.js','questions-focus.js','dialog-viewport.js','references.js','output-review.js','assessment-analysis.js','question-authoring.js','ai-router.js'])
shutil.copytree(SRC,OUT,dirs_exist_ok=True)
(OUT/'index.html').write_text(html,encoding='utf-8')
(OUT/'assets').mkdir(exist_ok=True)
vendor=ROOT/'node_modules'/'@mlc-ai'/'web-llm'
shutil.copyfile(vendor/'lib'/'index.js',OUT/'assets'/'webllm.mjs')
shutil.copyfile(vendor/'LICENSE',OUT/'assets'/'LICENCA-webllm.txt')
print('Docente Conectado: HTML gerado em dist/index.html.')

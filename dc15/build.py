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
# Normalize curriculum provenance and the 2026/1 PDF title while leaving the
# large legacy index source intact and keeping the correction reviewable here.
matrix_2026=ROOT/'dc15'/'assets'/'Matriz_Psicologia_Goiania_2026-1.pdf.b64'
if not matrix_2026.is_file(): raise ValueError('Matriz 2026/1 corrigida não encontrada em dc15/assets.')
matrix_2026_bytes=base64.b64decode(text(matrix_2026),validate=True)
legacy_city='IPA'+'MERI'
base=base.replace('PSICOLOGIA · Noturno · Bacharelado e Licenciatura','PSICOLOGIA · Goiânia · Noturno · Bacharelado e Licenciatura',1)
old_header='PSICOLOGIA-'+legacy_city+' · Matutino · Bacharelado'
base=base.replace('"source": "18-12-matriz de 2026-1 curso de psi.pdf", "header": "'+old_header+'"','"source": "Matriz_Psicologia_Goiania_2026-1.pdf", "header": "PSICOLOGIA · Goiânia · Matutino · Bacharelado"',1)
old_banner='<div class="cm-notice">O cabeçalho do arquivo de 2026 identifica Psicologia–'+legacy_city.title()+'. Essa identificação foi preservada para conferência docente.</div>'
base=base.replace(old_banner,'')
pdf64=base64.b64encode(matrix_2026_bytes).decode('ascii')
base,count=re.subn(r'("2026/1":\s*")[^"]+("\s*[,}])',lambda m:m.group(1)+pdf64+m.group(2),base,count=1)
if count!=1: raise ValueError('PDF incorporado da matriz 2026/1 não pôde ser substituído.')
if legacy_city in base.upper(): raise ValueError('Título anterior da matriz 2026/1 ainda aparece na saída do sistema.')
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
# Textos que descreviam a versão sem IA integrada.
outdated=[
    ('Concepção: Flávio da Silva Borges · © 2026. Todos os direitos reservados.','Autoria e concepção: Flávio da Silva Borges · © 2026 Flávio da Silva Borges. Todos os direitos reservados.'),
    ('Concepção: Flávio da Silva Borges.">','Autoria: Flávio da Silva Borges. Todos os direitos reservados."><meta name="author" content="Flávio da Silva Borges"><meta name="copyright" content="© 2026 Flávio da Silva Borges. Todos os direitos reservados.">'),
    ('<strong>O prompt prepara o pedido; as questões serão produzidas no GPT.</strong>','<strong>Toda questão feita com IA precisa da sua revisão.</strong>'),
    ('A elaboração e a revisão por IA são preparadas em um texto para copiar ao chat. Não há geração automática por IA dentro deste HTML.','As questões podem vir da IA do sistema, da sua própria IA ou ser escritas por você. Todas passam pela sua conferência.'),
    ('Esta etapa é opcional. Depois de revisar as questões produzidas no chat, você pode cadastrá-las, imprimir as versões e guardar um backup.','Aqui ficam as questões que você guardou. Revise cada uma, monte a prova e guarde uma cópia de segurança.'),
    ('<small>Elaborador de prompts</small>','<small>Elaboração e montagem de provas</small>'),
]
for before, after in outdated:
    if before not in base: raise ValueError('Texto não encontrado: '+before[:50])
    base=base.replace(before,after)
# A abertura volta a pedir ciência quando as orientações mudam.
if base.count("const DC_GUIDANCE_VERSION='2026-12-20.3'")!=1: raise ValueError('Versão das orientações não encontrada.')
base=base.replace("const DC_GUIDANCE_VERSION='2026-12-20.3'","const DC_GUIDANCE_VERSION='2026-12-22.1'",1)
# Mudar valor, duração ou instruções não altera as questões: a conferência fica preservada.
review_keeps=[
    ("if(recent&&key!=='title'&&key!=='teacher')dcInvalidateItemReviews(e);","if(recent&&key==='discipline')dcInvalidateItemReviews(e);"),
    ("'references','dcn','instructions','duration','target','purpose'].includes(key))dcInvalidateItemReviews(e)","'references','dcn','purpose'].includes(key))dcInvalidateItemReviews(e)"),
]
for before, after in review_keeps:
    if base.count(before)!=1: raise ValueError('Regra de conferência das questões não encontrada.')
    base=base.replace(before,after,1)
for before, after in revised:
    if before in base:
        base=base.replace(before,after,1)
if '2026-11-12.docx' in base or '3.4.16 e 3.14' in base:
    raise ValueError('A referência retirada ao PPC ainda aparece no HTML de produção.')

pattern=r'(<script id="planSource" type="application/octet-stream">)([^<]+)(</script>)'
def plan(m):
    decoded=base64.b64decode(m[2],validate=True).decode('utf-8')
    for before, after in [('<b>Local</b><span>sem envio de dados</span>','<b>Neste navegador</b><span>onde os rascunhos ficam</span>'),('Nenhum dado é enviado para serviços externos.','Os textos só saem deste navegador quando você usa a IA do sistema.')]:
        if before not in decoded: raise ValueError('Texto do plano não encontrado: '+before[:50])
        decoded=decoded.replace(before,after)
    decoded=decoded.replace('As verificações são locais; não há IA conectada nem aprovação institucional automática.', 'Os registros ficam no navegador. Revise o documento antes de aplicar; o sistema não aprova planos automaticamente.')
    decoded=decoded.replace("field('Créditos','credits','Dado de referência. O protótipo não converte créditos automaticamente.','number')", "field('Créditos','credits','Informe a quantidade indicada para a disciplina: valores comuns são 03, 04 e 06. Estágios obrigatórios e disciplinas de licenciatura podem ter outra quantidade; confira o código na matriz curricular correspondente.','number')")
    decoded=decoded.replace("field('Carga horária oficial em horas de 60 minutos','targetHours','Informe após conferir a unidade no documento oficial. Aulas e horas são calculadas separadamente.','number')", "field('Carga horária oficial em horas de 60 minutos','targetHours','Informe a carga horária oficial da matriz da turma. Como referência frequente: 03 créditos = 45h, 04 = 60h e 06 = 90h. Para estágios obrigatórios e formação de professores, confira os créditos e a carga horária da matriz aplicável; os dados de estágio variam. Aulas e horas são calculadas separadamente.','number')")
    active_fields_before="const actionFields=[['title','Nome da atividade','text'],['objective','Objetivos e competências','textarea'],['steps','Preparação, etapas e atuação dos estudantes e do professor','textarea'],['resources','Materiais, espaços e recursos','textarea'],['dates','Datas, duração e carga horária','text'],['evidence','Produto, registro e comprovação','textarea'],['criteria','Critérios de avaliação e feedback','textarea'],['frequency','Critérios e forma de registro de frequência','textarea'],['score','Pontuação e composição em N1/N2','text'],['references','Referências de apoio utilizadas na atividade','textarea']];"
    active_fields_after="const actionFields=[['title','Nome da atividade','text'],['objective','Objetivos e competências','textarea'],['steps','Preparação, etapas e atuação dos estudantes e do professor','textarea'],['resources','Materiais, espaços e recursos','textarea'],['dates','Datas, duração e carga horária','text'],['evidence','Produto, registro e comprovação','textarea'],['criteria','Critérios de avaliação e feedback','textarea'],['frequency','Critérios e forma de registro de frequência','textarea'],['score','Pontuação e composição em N1/N2','text'],['references','Referências de apoio utilizadas na atividade','textarea']];const activeFields=[['title','Nome da atividade','text'],['objective','Objetivos e competências','textarea'],['participants','Número de estudantes e organização dos participantes/grupos','text'],['steps','Problema ou tarefa, etapas e atuação dos estudantes e do professor','textarea'],['resources','Materiais, espaços e recursos necessários','textarea'],['dates','Duração, frequência e momento no cronograma','text'],['evidence','Produto, registro e evidência de aprendizagem','textarea'],['criteria','Como será avaliada: critérios e feedback','textarea'],['frequency','Critérios e forma de registro de frequência','textarea'],['score','Pontuação e composição em N1/N2, se aplicável','text'],['references','Referências de apoio utilizadas na atividade','textarea']];"
    if active_fields_before not in decoded: raise ValueError('Estrutura de atividades ativas não encontrada no módulo do plano.')
    decoded=decoded.replace(active_fields_before,active_fields_after,1)
    activity_cards_before="function activityCards(list){const arr=current()[list];"
    activity_cards_after="function activityCards(list){const arr=current()[list],fields=list==='activities'?activeFields:actionFields;"
    if activity_cards_before not in decoded: raise ValueError('Renderização das atividades não encontrada.')
    decoded=decoded.replace(activity_cards_before,activity_cards_after,1)
    decoded=decoded.replace('${actionFields.map(([k,l,t])=>field(l,`${list}.${i}.${k}`,\'\',t)).join(\'\')}', '${fields.map(([k,l,t])=>field(l,`${list}.${i}.${k}`,\'\',t)).join(\'\')}',1)
    row_defaults_before="activities:{title:'',objective:'',steps:'',dates:'',criteria:'',evidence:''}"
    row_defaults_after="activities:{title:'',objective:'',participants:'',steps:'',resources:'',dates:'',criteria:'',evidence:'',score:''}"
    if row_defaults_before not in decoded: raise ValueError('Campos-base das atividades ativas não encontrados.')
    decoded=decoded.replace(row_defaults_before,row_defaults_after,1)
    active_validation_before="if(!p.activities.length)add('error','ativas','Metodologias ativas não planejadas','Inclua atividades com ação do estudante, etapas e avaliação.');p.activities.forEach((r,i)=>{if(['title','objective','steps','dates','criteria','evidence'].some(k=>!String(r[k]||'').trim()))add('warning','ativas','Atividade ativa '+(i+1)+' incompleta','Verifique nome, objetivos, etapas, datas, produto e critérios.');});"
    active_validation_after="if(p.activities.length<2)add('error','ativas','Planejar pelo menos duas metodologias ativas','Inclua pelo menos duas atividades distintas e contextualizadas para a turma; citar somente o nome da metodologia não é suficiente.');p.activities.forEach((r,i)=>{if(['title','objective','participants','steps','resources','dates','criteria','evidence'].some(k=>!String(r[k]||'').trim()))add('warning','ativas','Atividade ativa '+(i+1)+' incompleta','Informe objetivo e conteúdo, participantes, etapas, materiais, duração, produto/evidência e critérios de avaliação e feedback.');});"
    if active_validation_before not in decoded: raise ValueError('Regra de revisão das atividades ativas não encontrada.')
    decoded=decoded.replace(active_validation_before,active_validation_after,1)
    decoded=decoded.replace("'Cada atividade contém um planejamento próprio. Descreva a ação do estudante, a mediação docente e a evidência de aprendizagem.'", "'Planeje pelo menos duas atividades distintas e contextualizadas à disciplina e à turma. Em cada uma, descreva a ação do estudante, a mediação docente, participantes, materiais, etapas, duração, evidências e avaliação.'",1)
    decoded=decoded.replace('p.activities.length>0&&p.aiRules','p.activities.length>=2&&p.aiRules',1)
    decoded=decoded.replace("values:parsePlanText(text)};reviewPDF()", "values:(()=>{const values=parsePlanText(text);if(values.specific&&window.DC15NormalizeImportedSpecific)values.specific=window.DC15NormalizeImportedSpecific(values.specific);return values})()};reviewPDF()")
    law_before='A mediação pedagógica e as decisões avaliativas permanecerão sob responsabilidade docente.\';'
    if law_before not in decoded: raise ValueError('Texto-base de IA não encontrado no módulo do plano.')
    decoded=decoded.replace(law_before,'A mediação pedagógica e as decisões avaliativas permanecerão sob responsabilidade docente, conforme a Resolução CNE/CP nº 1/2026.\';',1)
    inner=inject(decoded,['calendar.js','pedagogy.js','imports-plan.js','focus.js','dialog-viewport-plan.js','references.js','plan-ai.js','plan-import.js','guide-plan.js'])
    return m[1]+base64.b64encode(inner.encode()).decode()+m[3]
html,n=re.subn(pattern,plan,base)
if n!=1: raise ValueError('Esperado um único módulo de planos')
html=inject(html,['question-standards.js','model.js','bank.js','equations.js','word-reader.js','imports.js','materials.js','questions-focus.js','dialog-viewport.js','references.js','paper-puc.js','output-review.js','assessment-analysis.js','question-authoring.js','ai-router.js','paper-rules.js','ai-paste.js','ai-policy.js','ai-generate.js','integrity.js','guide-questions.js'])
shutil.copytree(SRC,OUT,dirs_exist_ok=True)
(OUT/'index.html').write_text(html,encoding='utf-8')
(OUT/'referencias').mkdir(exist_ok=True)
(OUT/'referencias'/'Matriz_Psicologia_Goiania_2026-1.pdf').write_bytes(matrix_2026_bytes)
(OUT/'assets').mkdir(exist_ok=True)
vendor=ROOT/'node_modules'/'@mlc-ai'/'web-llm'
shutil.copyfile(vendor/'lib'/'index.js',OUT/'assets'/'webllm.mjs')
shutil.copyfile(vendor/'LICENSE',OUT/'assets'/'LICENCA-webllm.txt')
print('Docente Conectado: HTML gerado em dist/index.html.')

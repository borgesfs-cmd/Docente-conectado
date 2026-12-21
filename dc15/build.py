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
pattern=r'(<script id="planSource" type="application/octet-stream">)([^<]+)(</script>)'
def plan(m):
    decoded=base64.b64decode(m[2],validate=True).decode('utf-8')
    decoded=decoded.replace('As verificações são locais; não há IA conectada nem aprovação institucional automática.', 'Os registros ficam no navegador. Revise o documento antes de aplicar; o sistema não aprova planos automaticamente.')
    inner=inject(decoded,['calendar.js','pedagogy.js','imports-plan.js','focus.js','dialog-viewport-plan.js'])
    return m[1]+base64.b64encode(inner.encode()).decode()+m[3]
html,n=re.subn(pattern,plan,base)
if n!=1: raise ValueError('Esperado um único módulo de planos')
html=inject(html,['model.js','bank.js','imports.js','questions-focus.js','dialog-viewport.js'])
shutil.copytree(SRC,OUT,dirs_exist_ok=True)
(OUT/'index.html').write_text(html,encoding='utf-8')
(OUT/'assets').mkdir(exist_ok=True)
vendor=ROOT/'node_modules'/'@mlc-ai'/'web-llm'
shutil.copyfile(vendor/'lib'/'index.js',OUT/'assets'/'webllm.mjs')
shutil.copyfile(vendor/'LICENSE',OUT/'assets'/'LICENCA-webllm.txt')
print('Docente Conectado: HTML gerado em dist/index.html.')

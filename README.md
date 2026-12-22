# Docente Conectado

Sistema HTML de apoio ao planejamento de ensino e à organização de avaliações na PUC Goiás.

## Conteúdo

- Aplicação HTML independente em `docs/index.html`.
- Prompt mestre e documentação em `docs/referencias/`.
- Calendário acadêmico PUC Goiás 2027 em `docs/referencias/Calendario_Academico_PUC_Goias_2027.pdf`.
- Workflow do GitHub Actions para publicar atualizações no GitHub Pages.
- Critérios de qualidade, critérios de aceite e plano de testes permanentes em `docs/referencias/Criterios_de_Qualidade_e_Testes.md`; instruções para Codex/Work em `AGENTS.md`.
- Endpoint opcional de geração automática em nuvem para a implantação Vercel, com fallback local e modelos gratuitos fixados em `api/ai/generate.js`.

## Como usar

Abra o site publicado: https://borgesfs-cmd.github.io/Docente-conectado/

Os rascunhos são armazenados localmente no navegador e perfil utilizados; não há banco central nem sincronização automática.

O módulo de questões oferece rascunho automático (roteador gratuito em nuvem com retorno local) e prompt copiável para ferramenta externa. Também permite montar tabelas, criar gráficos com dados do professor e pesquisar/anexar imagens e charges, com revisão de fonte e licença.

## Publicação

O GitHub Pages está configurado para usar GitHub Actions. Cada atualização na branch `main` inicia a validação e, se ela passar, a publicação do conteúdo montado em `dist/`.

## Referências do projeto

Consulte `docs/referencias/Docente_Conectado_Detalhamento_do_Sistema_v2.md` para escopo, processo, limitações e calendário acadêmico.

## Atualização v15

Consulte [melhorias, formato de uso e testes da v15](MELHORIAS_V15.md). O GitHub Pages publica a pasta de saída `dist/` montada a partir de `docs/` e `dc15/`, após validação. A importação local é de texto (DOCX e PDF selecionável); não há OCR. Nenhuma API de IA paga é necessária.

## Atualização de dezembro de 2026: ciclo com IA gratuita e modelo de prova

- **Pedido curto e resposta colada (QA-01, QA-02, QA-03).** O professor copia o pedido, usa a IA de sua preferência e cola a resposta inteira. O sistema separa as questões, mostra a prévia e gera um pedido de correção para as incompletas (`dc15/ai-paste.js`). O pedido detalhado continua disponível.
- **4 ou 5 alternativas** nas questões objetivas, à escolha do professor.
- **Materiais da disciplina.** Até 8 arquivos PDF, DOCX, PPTX ou TXT, lidos no navegador; entram no pedido os trechos mais próximos dos conteúdos (`dc15/materials.js`, `dc15/word-reader.js`).
- **Modelo institucional (QA-05).** Times New Roman 11, margens 1,5/1,5/1,5/2,5 cm, duas colunas e rodapé com curso, período e turno. Há um tipo para prova da disciplina e outro para Avaliação Interdisciplinar, com capa e questões de percepção (`dc15/paper-puc.js`). Discursivas seguem o Enade: itens com valor, padrão de resposta e até 15 linhas.
- **Gabarito protegido (QA-06).** Marcas como “(correta)” bloqueiam a versão do aluno. Alternativas destacadas em um Word importado vão só para o gabarito do professor (`dc15/paper-rules.js`).
- **Conferência preservada.** Mudar valor, duração ou instruções não apaga a revisão das questões.
- **Endpoint de IA.** Corrigido o caminho do módulo compartilhado, que impedia a função de iniciar.

Planos de Ensino e Questões/Avaliações continuam independentes.

## Autoria

© 2026 Flávio da Silva Borges. Todos os direitos reservados. Veja [AUTORIA.md](AUTORIA.md).

## Prova pronta do professor

Na importação, o sistema apenas diagrama: não reescreve questões. Figuras (inclusive WMF/EMF com imagem embutida), tabelas com mesclas, caixas de texto, equações (`dc15/equations.js`), ênfases, recuos e alinhamentos do Word são trazidos na posição original; destaque em uma única alternativa é retirado por poder revelar o gabarito. Além disso, a prévia confere se todas as linhas estão na versão final e o professor declara como a prova foi elaborada (`dc15/integrity.js`).

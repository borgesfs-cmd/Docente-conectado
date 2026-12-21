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

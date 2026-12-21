# Docente Conectado

Sistema HTML de apoio ao planejamento de ensino e à organização de avaliações na PUC Goiás.

## Conteúdo

- Aplicação HTML independente em `docs/index.html`.
- Prompt mestre e documentação em `docs/referencias/`.
- Calendário acadêmico PUC Goiás 2027 em `docs/referencias/Calendario_Academico_PUC_Goias_2027.pdf`.
- Workflow do GitHub Actions para publicar atualizações no GitHub Pages.

## Como usar

Abra o site publicado: https://borgesfs-cmd.github.io/Docente-conectado/

Os rascunhos são armazenados localmente no navegador e perfil utilizados; não há banco central nem sincronização automática.

O módulo de questões monta prompts para uso externo no GPT. Esta versão não contém integração direta com um modelo de IA para gerar sugestões nos campos do plano de ensino.

## Publicação

O GitHub Pages está configurado para usar GitHub Actions. Cada atualização na branch `main` inicia a publicação do conteúdo de `docs/`.

## Referências do projeto

Consulte `docs/referencias/Docente_Conectado_Detalhamento_do_Sistema_v2.md` para escopo, processo, limitações e calendário acadêmico.

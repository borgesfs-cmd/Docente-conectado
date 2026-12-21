# Docente Conectado

Sistema HTML de apoio ao planejamento de ensino e à organização de avaliações na PUC Goiás.

## Conteúdo

- Aplicação HTML independente em `docs/index.html`.
- Prompt mestre e documentação em `docs/referencias/`.
- Workflow do GitHub Actions para publicar o diretório `docs/` no GitHub Pages.

## Como usar

Abra `docs/index.html` em um navegador. Os rascunhos são armazenados localmente no navegador e perfil utilizados; não há banco central nem sincronização automática.

O módulo de questões monta prompts para uso externo no GPT. Esta versão não contém integração direta com um modelo de IA para gerar sugestões nos campos do plano de ensino.

## Publicação

O workflow publica o conteúdo de `docs/` após alterações na branch `main`. Para ativar a publicação, em **Settings → Pages**, selecione **GitHub Actions** como fonte. A URL esperada é `https://borgesfs-cmd.github.io/Docente-conectado/`.

## Referências do projeto

Consulte `docs/referencias/Docente_Conectado_Detalhamento_do_Sistema_v2.md` para escopo, processo, limitações e calendário acadêmico.

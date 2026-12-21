# Docente Conectado v15

A fonte estável em `docs/index.html` continua sendo a base. Os módulos em `dc15/` são combinados por `python3 dc15/build.py`; o GitHub Pages recebe `dist/`, somente depois dos testes. Planos e Avaliações permanecem independentes.

## Para o professor

- Na **conferência de saída**, use **Editar antes de exportar** para corrigir os dados e **Corrigir questões** para rever o conteúdo. O arquivo discente não leva o rótulo de versão ou os campos docentes. Indícios de gabarito no texto e pendências conhecidas retêm a saída discente até revisão. Apenas a versão do professor é identificada como tal. O sistema não aplica provas. O professor confirma data, semestre letivo (fevereiro–junho ou agosto–dezembro), numeração em sequência e valores antes de exportar. Conflitos são sinalizados sem alteração automática dos dados.

- Em **Questões e Avaliações**, **Importar prova para o modelo institucional** é a entrada para formatar uma prova já feita. Para criar ou abrir avaliações anteriores, use **Gerenciar avaliações**. As etapas de preparação, prompt e banco permanecem separadas.

- No **Plano de Ensino**, uma etapa por vez: toque em **Etapas do plano** para mudar de seção. Campos principais e ações de trabalho ficam à vista; ações auxiliares estão em **Mais opções**.

- No **Cronograma**, confirme o calendário do semestre. Em 2027/1, de 25 a 27 de março não entram aulas regulares. Uma data manual conflitante fica pendente até que o professor a confirme e justifique. Avaliações registradas em dias sem aula são sinalizadas para correção, não apagadas.
- Em **Planos de Ensino**, importe PDF com texto selecionável ou DOCX e confira as informações antes de criar um rascunho. Em **Questões e Avaliações**, os mesmos formatos estão disponíveis como referência ou como texto de prova. Tabelas, fórmulas e figuras podem exigir ajuste ou reinserção. Não há OCR. A leitura é local.
- Em **Questões e exportação**, filtre o banco local e importe itens JSON em lote com seleção prévia. A matriz de cobertura ajuda a revisar tema, competência, Bloom, formato, dificuldade prevista e pontuação. Importar ou reaproveitar não valida gabarito pedagógico, nem confirma dificuldade psicométrica.
- Em **Planos de Ensino**, use **Revisar plano por seção** ou **Comparar e editar sugestão**. Cada campo sugerível permite editar a proposta local e solicitar uma versão com IA. Em objetivos, editar uma proposta a seleciona automaticamente; o botão **Salvar alterações nos objetivos** aplica apenas o que foi escolhido. A geração tenta o roteador gratuito quando disponível e autorizado e, em seguida, pode tentar WebLLM local. O modelo local requer WebGPU e pode exigir um download grande. O texto permanece como rascunho até o professor aplicar.
- Antes de mudar de navegador ou origem, exporte os backups. O banco usa a persistência local já existente; não é sincronizado.

## Para manter o projeto

```sh
npm ci --ignore-scripts
npx --no-install playwright install chromium
npm run build
npm test
```

A edição web usa apenas o pacote aberto WebLLM, embarcado localmente em versão fixada para o piloto. O modelo e seu componente WebGPU são carregados sob demanda de endereços com revisão fixa. Confira a licença Apache-2.0 da biblioteca e do modelo de origem, o desempenho em português e o tamanho do download antes de oferecer o piloto aos docentes. A versão DOCX usa leitura de texto por APIs nativas sujeita a limites; não interpreta links, relacionamentos externos nem macros. O banco usa o armazenamento local existente e valida os campos segundo um esquema fixo, sem novos provedores.

O GitHub Actions usa Playwright, axe-core, Gitleaks e OSV-Scanner. Não incluir provas, gabaritos, informações de alunos, segredos ou outros materiais restritos em um repositório público. A verificação automática de acessibilidade cobre um conjunto de regras e não substitui revisão manual. Nenhuma API paga ou conta de IA é necessária para o fluxo comum.

### Análise no documento do professor

A versão docente pode incluir análise pedagógica da avaliação e de cada questão, além de um parecer psicométrico **pré-aplicação**. Campos declarados (competência, Bloom, dificuldade prevista), composição da prova e verificações estruturais orientam a conferência. As notas do professor são editáveis e não saem na prova do aluno. Não se estimam índices de dificuldade observada, discriminação, confiabilidade ou parâmetros de TRI sem dados de aplicação; o sistema não coleta respostas. Novas avaliações começam em **2027/1**; a data e o semestre continuam editáveis.

### Questões e recursos visuais

- O professor pode continuar preparando um prompt para uma ferramenta externa. O prompt pode solicitar gráficos, tabelas, imagens ou charges, com posição, legenda, descrição acessível, fontes e limites para não inventar dados.
- A geração automática também pode produzir um rascunho JSON de uma questão por vez e acrescentá-lo ao banco após validação. Quando disponível, o roteador em nuvem tenta modelos gratuitos em sequência; se falhar ou não estiver autorizado, o sistema tenta WebLLM local. O modelo local requer WebGPU.
- Tabelas podem ser montadas no editor existente; gráficos de barras e linhas podem ser criados no HTML com dados informados pelo professor e anexados à questão como imagem. Imagens locais também podem ser anexadas.
- A busca online opcional consulta o Wikimedia Commons. Cada resultado mostra autoria, licença informada e ficha da fonte; confirme as condições de reutilização antes de usar. A busca exige internet. A saída DOCX/PDF leva imagem, legenda e crédito quando cadastrados.
- O módulo não gera ilustrações bitmap por IA no navegador. Para uma charge ou ilustração original, use o prompt externo com orientação visual; o professor pode inserir o arquivo depois.

### Roteamento automático de IA

- O endpoint `/api/ai/generate` tenta primeiro três modelos da cota gratuita da Groq quando `GROQ_API_KEY` está configurada no servidor. Se a chave não estiver configurada ou a Groq falhar, tenta os modelos gratuitos definidos do Vercel AI Gateway. As credenciais ficam no servidor e não são enviadas ao navegador.
- O sistema pede autorização para enviar o contexto à nuvem uma vez por navegador. Se a nuvem falhar, não estiver configurada ou não for autorizada, tenta a IA local; se ela não estiver disponível, o prompt externo continua como alternativa.
- Depois de cada resposta, o professor pode pedir uma alternativa. O roteador exclui o modelo da resposta anterior e tenta outro; a interface confirma antes de substituir um rascunho editado e mantém o texto atual se não houver alternativa.
- A chave `AI_GATEWAY_API_KEY` só pode existir nas variáveis de ambiente server-side da implantação. Nunca inserir chave no HTML, no GitHub ou pedir credenciais aos professores.
- Para ativar Groq em produção, o administrador precisa guardar uma chave de projeto em `GROQ_API_KEY` nas variáveis de ambiente da Vercel. Sem essa chave, o endpoint mantém o Vercel AI Gateway como alternativa; sem credenciais para nenhum dos provedores, a interface mantém o fluxo local ou o prompt externo.
- Modelos gratuitos podem ter cota, disponibilidade e política de retenção variáveis. Não enviar dados pessoais nem conteúdo sigiloso de avaliação. Todo rascunho continua sujeito à revisão docente.
- Testes permanentes do endpoint estão em `tests/ai-router.test.mjs` e cobrem lista gratuita fixa, troca após 429, alternativa com modelo diferente, validação de campos/limites, indisponibilidade completa e endpoint sem segredo. Eles não fazem chamadas reais a provedores.
- A integração visual dos dois módulos é coberta por testes de navegador que substituem a chamada de IA por uma resposta controlada; isso verifica geração, edição e aplicação, mas não prova disponibilidade do provedor externo. A chave da Groq ainda precisa ser configurada em `GROQ_API_KEY` para usar essa alternativa direta. A implantação com Vercel OIDC está autenticada, mas o Gateway exige método de pagamento da equipe para créditos gratuitos.

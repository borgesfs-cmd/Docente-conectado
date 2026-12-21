# Docente Conectado v15

A fonte estável em `docs/index.html` continua sendo a base. Os módulos em `dc15/` são combinados por `python3 dc15/build.py`; o GitHub Pages recebe `dist/`, somente depois dos testes. Planos e Avaliações permanecem independentes.

## Para o professor

- Na **conferência de saída**, use **Editar antes de exportar** para corrigir os dados e **Corrigir questões** para rever o conteúdo. O arquivo discente não leva o rótulo de versão ou os campos docentes. Indícios de gabarito no texto e pendências conhecidas retêm a saída discente até revisão. Apenas a versão do professor é identificada como tal. O sistema não aplica provas. O professor confirma data, semestre letivo (fevereiro–junho ou agosto–dezembro), numeração em sequência e valores antes de exportar. Conflitos são sinalizados sem alteração automática dos dados.

- Em **Questões e Avaliações**, **Importar prova para o modelo institucional** é a entrada para formatar uma prova já feita. Para criar ou abrir avaliações anteriores, use **Gerenciar avaliações**. As etapas de preparação, prompt e banco permanecem separadas.

- No **Plano de Ensino**, uma etapa por vez: toque em **Etapas do plano** para mudar de seção. Campos principais e ações de trabalho ficam à vista; ações auxiliares estão em **Mais opções**.

- No **Cronograma**, confirme o calendário do semestre. Em 2027/1, de 25 a 27 de março não entram aulas regulares. Uma data manual conflitante fica pendente até que o professor a confirme e justifique. Avaliações registradas em dias sem aula são sinalizadas para correção, não apagadas.
- Em **Planos de Ensino**, importe PDF com texto selecionável ou DOCX e confira as informações antes de criar um rascunho. Em **Questões e Avaliações**, os mesmos formatos estão disponíveis como referência ou como texto de prova. Tabelas, fórmulas e figuras podem exigir ajuste ou reinserção. Não há OCR. A leitura é local.
- Em **Questões e exportação**, filtre o banco local e importe itens JSON em lote com seleção prévia. A matriz de cobertura ajuda a revisar tema, competência, Bloom, formato, dificuldade prevista e pontuação. Importar ou reaproveitar não valida gabarito pedagógico, nem confirma dificuldade psicométrica.
- Em **Planos de Ensino**, use **Revisar plano por seção** ou **Comparar e editar sugestão**. A função normal é local e baseada em regras. A IA experimental é opcional, somente para metodologia e conteúdo, em navegador compatível com WebGPU e após confirmação de download. Nenhum texto é enviado ao serviço de hospedagem do modelo. Abra por HTTPS ou localhost para usar esse piloto; o HTML aberto como arquivo funciona sem IA. Não é uma promessa de desempenho móvel nem de equivalência ao ChatGPT.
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

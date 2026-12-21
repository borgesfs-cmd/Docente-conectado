# Docente Conectado — documento mestre de processo e funcionalidades

## Identificação do pacote

- **Sistema:** Docente Conectado, aplicação HTML local.
- **Arquivo de base:** v14, revisão 1. A edição v15 é montada pelo processo descrito em MELHORIAS_V15.md.
- **Revisão do pacote:** 21/12/2026.
- **Módulos:** apoio a planos de ensino, apoio a prompts de questões e padronização/exportação de provas.

## 1. O que o sistema faz

### Planos de ensino

O módulo de planos organiza dados da disciplina e permite preencher os campos manualmente. Para Psicologia, a consulta à matriz curricular é um pré-preenchimento opcional: a regra do sistema direciona 1º–3º períodos à matriz 2026/1 e 4º–10º à matriz 2023/1. O professor escolhe os dados que quer aproveitar e pode editá-los. A matriz não confirma oferta no semestre e não fornece automaticamente ementa, conteúdos detalhados, competências ou cronograma.

A versão v15 inclui propostas editáveis locais. O piloto WebLLM pode gerar rascunhos de conteúdo e metodologia em navegadores compatíveis, após o professor aprovar o download do modelo. Não substitui a edição manual ou a revisão docente.

### Questões

O módulo de questões configura um pedido e gera um prompt para copiar e levar ao GPT. Permite elaborar questões, montar avaliações, revisar avaliações e construir rubricas, com escolhas de tipo/quantidade, Bloom, dificuldade e formatos de saída. A geração da resposta acontece fora do HTML. O professor revisa o conteúdo final.

### Padronização da prova

A partir de questões já cadastradas ou de uma prova pronta colada/importada, o modelo prepara versão do estudante e versão docente. Inclui o cabeçalho institucional atualizado:

- Pontifícia Universidade Católica de Goiás
- Escola de Ciências Sociais e da Saúde
- Curso
- Disciplina (código e nome)
- Turma
- Professor

O conteúdo da prova não é reescrito pelo modelo institucional. O cabeçalho pode aproveitar campos já informados e ser conferido antes da exportação. A versão docente mantém gabarito/critérios separados. Há exportação DOCX e impressão/salvamento como PDF no navegador. Importação de texto de DOCX, PDF com texto e TXT pode exigir conferência e reinserção de figuras, fórmulas ou diagramação.

## 2. IA e limites de integração

A versão não chama o ChatGPT nem API de IA paga. O piloto opcional executa o modelo no navegador. No módulo de questões, ele apenas monta o prompt. Para gerar sugestões dentro dos campos do plano seria necessária uma nova integração a API/serviço de IA, com modelo e credenciais configurados com segurança. A chave não deve ser exposta no código distribuído aos professores. O funcionamento atual não depende de uma conta de IA para preencher o plano manualmente ou usar os dados de matriz.

## 3. Armazenamento e transferência

Rascunhos são armazenados no `localStorage` do navegador e perfil em uso, sem banco central ou sincronização automática. O arquivo HTML compartilhado não compartilha rascunhos. Para mudar de dispositivo/perfil, usar exportação e importação de backup JSON quando disponível. Limpar dados do navegador pode apagar os registros.

## 4. Calendário acadêmico — situação e regra de uso

O PDF **Calendário Acadêmico PUC Goiás 2027** está na pasta de referências. O HTML incorpora calendários de 2027/1 e 2027/2. Confirme a fonte no Cronograma antes de aplicar. O recálculo protege as datas manuais e sinaliza avaliações em dias incompatíveis.

Em 2027/1, **25 a 27 de março são Semana Santa/Feriado/Recesso**; o sistema não gera aulas regulares nessas datas. A avaliação em data conflitante fica pendente de correção. Outros anos exigem calendário próprio.

## 5. Fluxo recomendado

1. Abrir o HTML mestre no navegador e confirmar que está usando a revisão incluída neste pacote.
2. Preencher os dados da disciplina/turma. Na consulta à matriz, conferir período, matriz, campus/turno e créditos antes de aproveitar dados.
3. Para questões, completar o contexto, gerar o prompt e levá-lo ao GPT com os documentos/trechos necessários.
4. Para prova padronizada, colar/importar o conteúdo já elaborado ou selecionar itens cadastrados; revisar cabeçalho, conteúdo, pontuação, imagens e separação do gabarito.
5. Exportar DOCX ou imprimir/salvar como PDF; conferir o arquivo gerado antes de aplicar.
6. Para cronograma, anexar o calendário institucional do semestre, excluir feriados/recessos e confirmar as datas propostas.

## 6. Responsabilidade e controle

O sistema não certifica conformidade automática com DCNs, Regimento, PPC ou calendário. Confirmar versão e aplicabilidade das fontes. Toda sugestão ou material produzido por IA exige revisão docente de conteúdo, precisão, clareza, pontuação, acessibilidade e adequação à turma. O professor responde pelo documento e avaliação final.

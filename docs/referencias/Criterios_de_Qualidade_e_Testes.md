# Critérios de qualidade e testes — Docente Conectado

**Escopo:** módulo de Planos de Ensino e módulo de Questões e Avaliações.  
**Revisão:** 21/12/2026.  
**Estado da integração com IA:** permanecem as duas rotas atuais — rascunho experimental local e prompt copiável para ferramenta externa. Conectores, chaves de API e novos provedores de IA ficam fora deste escopo.

## 1. Como usar estes critérios

Toda alteração funcional deve indicar quais critérios atende, acrescentar ou atualizar testes automatizados para os comportamentos alterados e passar pelo fluxo do GitHub Actions antes de publicação. Se um critério não puder ser testado automaticamente, registrar a verificação manual necessária na descrição da mudança.

Níveis de verificação:

- **Automatizado:** teste Playwright de comportamento, acessibilidade ou regressão no CI.
- **Manual:** revisão docente de precisão pedagógica, institucional, visual ou de usabilidade.
- **Evidência:** regra, documento institucional, dado ou decisão docente que sustenta o resultado. A ausência de evidência deve aparecer como pendência, nunca ser preenchida por suposição.

Os testes confirmam funcionamento e consistência estrutural. Não demonstram, por si, qualidade pedagógica de todo conteúdo gerado, conformidade institucional automática ou validade psicométrica.

## 2. Critérios — Planos de Ensino

| ID | Critério de aceite | Verificação mínima |
|---|---|---|
| PE-01 | Plano e avaliação mantêm seus dados e fluxos independentes. Uma alteração num módulo não apaga nem modifica o outro. | Teste de regressão em criação, edição, salvamento e retorno à lista. |
| PE-02 | Importação e pré-preenchimento preservam o texto de origem e permitem edição. Uma sugestão não substitui conteúdo existente sem ação explícita do professor. | Teste de importação e teste de confirmação/cancelamento de substituição. |
| PE-03 | Campos essenciais podem ser preenchidos manualmente. Ausência de dado institucional não bloqueia o trabalho; é mostrada como pendência ou campo vazio. | Testes de campos vazios, texto extenso e salvamento. |
| PE-04 | Ementa, objetivos, competências, conteúdo, metodologia, avaliação e cronograma podem ser revisados na visão completa antes da exportação. | Teste de ida e volta entre editor, visão completa e exportação. |
| PE-05 | O calendário do semestre selecionado é a referência das datas. Feriado, recesso e suspensão são sinalizados; o sistema não apaga nem remarca silenciosamente uma data informada pelo professor. | Teste com data letiva, data vedada, data manual conflitante e troca de semestre. |
| PE-06 | Verificações de coerência identificam relações ausentes ou incompatíveis entre objetivos, conteúdo, metodologia, avaliação e cronograma sem apresentar inferência como regra institucional. | Teste das regras implementadas; revisão manual da linguagem dos alertas. |
| PE-07 | Recomendações locais de IA são claramente identificadas como rascunho, editáveis e sujeitas a revisão. Erro, falta de WebGPU ou modelo indisponível não apagam o plano. | Testes de sucesso, falha simulada e preservação dos dados. |
| PE-08 | Os dados locais persistem no navegador e podem ser exportados conforme os recursos existentes. Mensagens explicam limites de origem, perfil ou armazenamento quando pertinentes. | Teste de persistência, exportação e recuperação. |

## 3. Critérios — Questões e Avaliações

| ID | Critério de aceite | Verificação mínima |
|---|---|---|
| QA-01 | O professor pode preparar um prompt para ferramenta externa sem que o sistema alegue ter obtido a resposta da IA. | Teste de composição e cópia do prompt. |
| QA-02 | O rascunho local informa seus requisitos e limitações, permite edição e só entra no banco após validação. Erro de geração ou JSON inválido não adiciona questão. | Teste de JSON válido, inválido, duplicado e falha do modelo. |
| QA-03 | Questões mantêm tipo, enunciado, comando, pontuação, conteúdo, nível cognitivo e campos de correção compatíveis com o formato. | Teste de validação para questão objetiva, discursiva e estudo de caso. |
| QA-04 | Alternativas e gabarito permanecem associados à questão correta após reordenação, edição, importação e exportação. | Teste de reordenação e revisão de saída. |
| QA-05 | A numeração é contínua, a pontuação total confere e o período acadêmico é interpretado conforme o semestre selecionado. Erros ficam destacados antes de exportar. | Testes de numeração, valores, datas e semestre. |
| QA-06 | Versão do professor pode conter gabarito, critérios e análise docente. A versão discente não expõe esses campos nem rótulos internos de professor. | Teste de conteúdo do DOCX/PDF discente e docente. |
| QA-07 | A análise pedagógica distingue observação estrutural, hipótese e avaliação do professor. Não relata dificuldade observada, discriminação, confiabilidade ou TRI como evidência sem dados de aplicação. | Teste de separação das versões; revisão manual da linguagem e dos limites. |
| QA-08 | Tabelas, gráficos, imagens e charges são vinculados à questão correta e mantêm legenda/descrição e fonte quando aplicável. Dados de gráficos vêm do professor; ausência de dados não gera números inventados. | Teste de associação após reordenação, entradas inválidas e prévia/exportação. |
| QA-09 | Imagem localizada na web mostra a ficha de origem e metadados disponíveis de autoria/licença. O sistema orienta a conferir as condições na fonte original e não declara autorização automática de reutilização. | Teste de erro de rede/metadados e inspeção manual de um resultado. |
| QA-10 | O prompt pode especificar visual solicitado, posição, legenda, descrição acessível e fonte. Para imagem original, deve pedir descrição/prompt visual, sem prometer geração de arquivo pelo HTML. | Teste de prompt com e sem recursos visuais. |
| QA-11 | A geração automática encaminha para modelos gratuitos permitidos, tenta outro após falha recuperável, não tem rota paga e preserva as rotas local/prompt quando a nuvem falha ou está desativada. | Testes de lista fixa, 429/5xx, limite de contexto e endpoint sem segredo; teste de integração no CI. |
| QA-12 | Antes do envio à nuvem, o professor vê aviso sobre transmissão a provedor externo e pode optar por seguir com IA local. | Revisão manual do aviso e teste do cancelamento. |
| QA-13 | Ao pedir alternativa, o endpoint exclui o modelo anterior, tenta outro modelo gratuito e preserva o texto se não houver opção ou a chamada falhar. A interface confirma a substituição de texto editado. | Testes de exclusão de modelo, esgotamento de lista e regressão da saída. |

## 4. Critérios transversais

- **Acessibilidade:** controles com nome acessível, associação entre rótulos e campos, foco visível, uso por teclado e mensagens de estado legíveis por tecnologia assistiva.
- **Telas pequenas:** diálogos, campos, prévias e exportações não podem cortar ações essenciais em largura de celular.
- **Integridade:** validar dados na entrada; informar erro em linguagem clara; não descartar conteúdo ao falhar validação, IA, rede ou exportação.
- **Privacidade e segurança:** não adicionar segredos, chaves de API, provas reais, respostas de estudantes ou dados pessoais ao repositório público. Não introduzir envio externo de dados sem mudança de escopo e decisão explícita.
- **Fontes institucionais:** identificar documento, versão e aplicabilidade quando disponíveis. Não converter recomendação em regra normativa.
- **Exportação:** revisar visualmente DOCX e PDF em amostras representativas, incluindo acentos, paginação, tabelas, imagens, créditos, gabarito e separação de versões.
- **Desempenho:** operações demoradas informam progresso e mantêm controles previsíveis. Falha ou cancelamento preserva dados existentes.

## 5. Fluxo permanente de verificação

Em cada alteração de código:

1. Conferir a instrução do projeto e os critérios relacionados antes de editar.
2. Implementar um escopo pequeno; não reescrever o HTML gerado em `dist/` como fonte de verdade.
3. Acrescentar ou atualizar teste Playwright que reproduza o comportamento alterado e uma regressão provável.
4. Rodar `npm run build` e `npm test`.
5. Conferir o diff, acessibilidade dos novos diálogos/controles e ausência de material restrito.
6. Abrir pull request ou revisar a alteração proposta. O CI deve passar antes de publicar; findings devem ser corrigidos ou justificados por evidência.
7. Registrar verificações manuais necessárias, limitações conhecidas e critério ainda não coberto.

O fluxo atual no GitHub Actions instala as dependências, verifica segredos e vulnerabilidades, compila o site, executa Playwright e só publica quando a validação passa. O teste local no ambiente de desenvolvimento também deve ter Chromium disponível.

## 6. Cobertura automatizada já presente e lacunas

Na revisão atual, `tests/docente.test.mjs` tem 18 testes funcionais de interface, e `tests/ai-router.test.mjs` acrescenta 7 testes de endpoint/roteamento (25 no total). Eles cobrem calendário e troca de semestre, preservação de sugestão, importação de PDF/DOCX, acessibilidade de diálogos selecionados, modos de navegação, separação das saídas, edição e numeração, associação de anexos, análise docente, presença de recursos visuais no prompt e validação de dados de gráfico.

Essa cobertura não significa que todos os critérios desta matriz já possuem um teste específico. Ao alterar um comportamento, acrescentar o teste correspondente. Prioridades de expansão:

1. consentimento de nuvem negado, falha do endpoint e fallback local sem perda de dados;
2. questão inválida ou duplicada não adicionada ao banco;
3. exportação com tabela, gráfico e crédito em cada tipo de saída;
4. erro de rede e metadados ausentes na busca de imagens;
5. cobertura móvel/acessível de todos os diálogos de autoria e exportação;
6. consistência de soma de pontos, alternativas e gabarito após múltiplas edições.

A revisão humana continua necessária para adequação curricular, precisão das fontes, qualidade de item, direitos de imagem, legibilidade e experiência real de professores.

## 7. Instruções de revisão para Codex/Work

Ao trabalhar neste repositório:

- Leia este arquivo e `AGENTS.md`; mantenha os módulos de Plano e Questões independentes.
- Para cada mudança, informe os IDs de critérios atendidos e os testes criados/atualizados.
- Priorize falhas concretas, regressões e risco de dados; diferencie bug de preferência editorial.
- Não invente fonte ou regra institucional e não declare validação psicométrica empírica sem dados.
- Preserve os dois fluxos atuais de apoio à IA. Não adicione conectores, API, credenciais nem envio externo de dados neste escopo.
- Nunca edite `dist/index.html` manualmente; gere-o por `npm run build`.
- Não remova ou enfraqueça teste para fazer o CI passar. Se uma verificação não puder rodar, explique a causa e use o CI do GitHub.
- Em qualquer mudança de saída, verifique separadamente documento do professor e documento discente.
- Ao finalizar, resuma comportamento, arquivos, testes executados, resultado do CI e limites que ainda exigem revisão docente.

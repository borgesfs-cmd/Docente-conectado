# Instruções do repositório — Docente Conectado

## Objetivo
Manter uma aplicação HTML para apoio a Planos de Ensino e Questões/Avaliações. Os critérios de aceite e a matriz de testes estão em [docs/referencias/Criterios_de_Qualidade_e_Testes.md](docs/referencias/Criterios_de_Qualidade_e_Testes.md).

## Regras de trabalho
- Preserve a independência funcional e de dados entre Planos de Ensino e Questões/Avaliações.
- Antes de alterar código, leia os critérios relevantes. Informe os IDs atendidos na descrição da alteração.
- A rota server-side do Vercel AI Gateway é permitida somente com os modelos gratuitos fixados no endpoint, sem fallback pago; as credenciais ficam no ambiente server-side. Não acrescente conectores MCP, credenciais client-side ou novos provedores sem autorização. Mantenha o prompt copiável e o fallback local.
- Trate saída de IA como rascunho editável. Não substitua dados sem ação do professor e não alegue qualidade pedagógica, conformidade normativa ou validade psicométrica empírica sem evidência adequada.
- Preserve cabeçalhos, versão docente/discente, período letivo, numeração e associação de visuais com questões.
- Edite fontes em `dc15/` e `docs/`; `dist/` é produto gerado. Não faça alterações manuais em `dist/index.html`.
- Para mudança funcional, crie ou atualize teste automatizado de comportamento e regressão; o endpoint deve ter testes de roteamento, limites e falhas. Mantenha verificações de acessibilidade em diálogos e controles novos.
- Antes de concluir, rode `npm run build` e `npm test`, confira o diff e reporte o resultado real. Não enfraqueça nem remova testes para obter aprovação.
- Não inclua provas reais, respostas de estudantes, dados pessoais ou segredos no repositório público.
- Separe defeito funcional de preferência editorial. Quando faltar regra ou documento institucional, sinalize a pendência.

## Revisão final
Informe o que mudou, os critérios atendidos, os testes e CI observados, limitações e qualquer revisão docente necessária. A publicação depende do CI já configurado.

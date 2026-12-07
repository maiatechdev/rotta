# Critique da Etapa 4: resultado da varredura

Data: 06/12/2026. Escopo: as telas alteradas pelos 22 itens de `2026-12-06-etapa4-varredura.md`, ou seja, T1 a T10 e a página 404. Cada uma foi vista com os estados carregando, vazio e erro, nos temas claro e escuro, a 1280 e 768 px.

## Como foi feito

- Capturas refeitas com os mesmos nomes em `docs/design/capturas/`, e vistas em folhas de contato. A conferência começou pelas telas que mais mudaram:
  - T5 nas duas larguras;
  - T3 nos três papéis;
  - T10;
  - T2, T4 e T8 a 768 px;
  - T1;
  - os estados de erro e vazio;
  - o relatório no tema escuro.
- Roteiros de cada tela: t2 a t10, polish, completude, p1b e rota.
- Fluxo da demo de ponta a ponta.
- `/kit` com 39 seções, sem erro de console.
- Teclado: nenhuma rota sem foco visível.
- axe-core em 53 combinações: 0 violações, depois das duas correções abaixo.

## Itens aplicados

Todas as correções foram feitas em componentes. Nenhuma tela ganhou estilo próprio.

| # | Resultado na captura |
|---|---|
| 1 | T5 sem cartões. Evidências, comentários e histórico ficam em lista aberta. Ações e Etapas da entrega ficam numa coluna lateral separada por uma linha (`ColunaLateral`) |
| 2 | Vazio e erro sem caixa, alinhados à esquerda. O título diz o que falhou ("Não foi possível carregar o projeto"). A trilha e o título da página continuam visíveis em T4, T5 e T8 |
| 3 | T3 com um selo de status por projeto. As contagens viram texto secundário (`StatusProjeto`) |
| 4 | "Registrar evidência" em contorno nas linhas da home do Rafael |
| 5 | Quando o selo mostra o atraso, o prazo mostra só a data. "venceu há" saiu do produto (`atrasoNoSelo`) |
| 6 | T10 com uma tabela só e uma linha de grupo por organização (`LinhaGrupo`) |
| 7 | O campo de Ações da empresa se chama "Comentário da decisão" |
| 8 | Abaixo de 1024 px, os marcos ficam empilhados na vertical, com "hoje" e a prestação de contas entre eles. Nada fica cortado |
| 9 | Relatório a 768 px: evidências e aprovação descem para dentro da linha da entrega, com rótulo |
| 10 | Barra superior em uma linha a 768 px: o cargo some e o nome fica |
| 11 | T5 da empresa a 768 px: "Aprovar entrega" aparece logo abaixo do cabeçalho |
| 12 | T1: os três atalhos com o nome à esquerda e o cargo à direita (`BotaoAtalho`) |
| 13 | A coluna se chama "Estado" em todas as telas. Na T5, o bloco de passos se chama "Etapas da entrega" |
| 14 | T9: "TRL 2, meta 5" |
| 15 | A classe `numeros` só alinha os algarismos. Quem precisa de peso 600 declara no componente |
| 16 | `text-xs` e `text-xl` foram trocados pelos tokens `text-rotulo` e `text-subtitulo` |
| 17 | Os níveis vazios do TRL têm contorno `--line-strong` |
| 18 | "0 de 4" sem quebra na coluna Marcos |
| 19 | O limite de 20 MB aparece assim que o arquivo é escolhido |
| 20 | Marco sem entregas aparece como "Planejado" |
| 21 | O título do assistente recebe foco sem contorno |
| 22 | A folha do relatório fica clara no tema escuro, e o logo não aparece mais num retângulo branco |

## Achados durante a conferência (corrigidos)

1. **O `cn` apagava os tamanhos da escala.** O tailwind-merge não conhecia `text-rotulo`, `text-pequeno` e os outros tokens de tamanho, e os lia como cor. Quando a lista também tinha uma cor (`text-apoio`), o tamanho sumia. O caso visível era o selo do marco no relatório, que herdava os 20 px do título. A escala agora fica registrada em `src/lib/cn.ts`, e `componentes.md` explica que um token novo também precisa entrar ali. Os selos voltaram a 12 px em todas as telas.
2. **O carregamento não tinha h1.** O axe acusou "page-has-heading-one" em T4 e T5. Ele media antes de os dados chegarem, e o esqueleto de carregamento não tinha título. Quem usa leitor de tela passava pelo mesmo vazio. Agora, nas consultas que são a página inteira, o rótulo "Carregando o projeto" vira o h1, visível só para leitor de tela.

## O que fica

- **Trilha do relatório vazio.** Mostra "Projetos / Projeto", porque esse estado não recebe o nome do projeto. Isso só vai mudar quando o MVP tiver a API real.
- **Linha de assinatura no relatório.** O traço acima de "Aprovada por" é intencional (`BlocoAssinatura`).
- **Aviso conhecido do roteiro p1.** O erro de atualização do service worker do MSW aparece também no site publicado. Vem do roteiro e não desta etapa.

## Regras novas no ai-slop

As 7 regras da proposta entraram em `docs/design/ai-slop/README.md`, com a data de 06/12/2026.

## Nota

| Heurística | Etapa 2 | Agora | Motivo |
|---|---|---|---|
| Visibilidade do estado | 3 | 4 | Nada fica cortado a 768 px; um selo por entrega |
| Linguagem do mundo real | 3 | 4 | Um formato para atraso ("atrasada há") e para TRL ("TRL 3, meta 6") |
| Consistência | 2 | 3 | "Estado" em todo lugar, prazo sem repetição, tipografia só com tokens |
| Prevenção de erros | 2 | 3 | O campo da decisão tem nome próprio; o limite de tamanho aparece na hora |
| Estética e minimalismo | 2 | 3 | Sem caixas em volta de conteúdo, sem pilha de selos, um primário por área |
| Recuperação de erros | 3 | 4 | Erros dizem o que falhou e mantêm a página |

As outras quatro notas não mudaram: controle e liberdade 3, reconhecer 3, flexibilidade 2 e ajuda 2. O total vai de 25 para **31/40**.

O que segura a nota já está fora do escopo da curadoria: aprovar não tem como desfazer, e não há atalhos nem ações em lote.

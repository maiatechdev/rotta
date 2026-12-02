# Referências de layout

Pesquisa de 01/12/2026. As referências orientam layout, ritmo e hierarquia. Paleta, fonte e logo não mudam.

**Como foi verificado:** os links vieram de busca na web e as notas se apoiam nos resumos retornados. As páginas e telas ainda não foram abertas para análise visual. A coluna "O que aproveitar" é leitura de projeto da equipe, não afirmação das fontes.

## Sobre a taste skill

A versão instalada (`design-taste-frontend`, tasteskill 2.5.1) é voltada a sites de marketing: hero, fotografias, uma seção por tela. Essas regras não servem a um app B2B denso, então ela não foi usada como fonte de referências. Também não foi invocada, porque declara um hook de `Stop`, e o instalador a marcou como risco crítico (Gen) e médio (Snyk). Os scripts dela não foram executados.

Calibração adotada, conforme a seção 9 do `CLAUDE.md`: densidade média a alta, variação de layout moderada, movimento mínimo.

## Portfólio (T2, T3)

| Referência | O que aproveitar |
| --- | --- |
| [Linear · Initiatives](https://linear.app/docs/initiatives) | Visão de portfólio em lista: nome, responsável, data alvo e saúde, sem precisar abrir cada item |
| [Linear · Project updates](https://linear.app/docs/initiative-and-project-updates) | Atividade recente em ordem cronológica, com mudanças de prazo registradas |
| [Carbon · Data table](https://carbondesignsystem.com/components/data-table/usage/) | Tabela densa como estrutura principal, no lugar de grade de cards |

## Marcos (T4, T7)

| Referência | O que aproveitar |
| --- | --- |
| [Linear · Project milestones](https://linear.app/docs/project-milestones) | Marco com nome, data alvo e progresso; as entregas ficam filtradas pelo marco |
| [Atlassian · Progress tracker](https://atlassian.design/components/progress-tracker) | Sequência de etapas com a etapa atual evidente |

## Detalhe com aprovação (T5, T6)

| Referência | O que aproveitar |
| --- | --- |
| [GitHub · Pull request reviews](https://docs.github.com/en/pull-requests/reference/pull-request-reviews) | Decisões explícitas (aprovar ou pedir mudança) e a revisão registrada na própria linha do tempo |
| [GOV.UK · Task list](https://design-system.service.gov.uk/components/task-list) | Cada item com seu estado escrito ao lado |
| [GOV.UK · Tag](https://design-system.service.gov.uk/components/tag/) | Selo usado só para estado, nunca como botão ou enfeite |

## Estados e telas vazias (todas)

| Referência | O que aproveitar |
| --- | --- |
| [Carbon · Status indicator](https://carbondesignsystem.com/patterns/status-indicator-pattern) | Estado combina forma, cor e texto |
| [Atlassian · Empty state](https://atlassian.design/components/empty-state) | Tela vazia diz o motivo e a próxima ação |

## Relatório imprimível (T8)

| Referência | O que aproveitar |
| --- | --- |
| [Smashing Magazine · Print stylesheets](https://www.smashingmagazine.com/2018/05/print-stylesheets-in-2018) | `@media print`, esconder navegação, controlar quebras de página |
| [Piccalilli · Printing the web](https://piccalil.li/blog/printing-the-web-making-webpages-look-good-on-paper/) | Ajustes de tipografia e layout para papel |

Ponto técnico para a T8: o suporte do navegador às caixas de margem do `@page` é limitado. "Exportar PDF" no protótipo pode usar a impressão do navegador.

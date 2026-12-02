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

## Personalidade visual em app denso (02/12/2026)

Páginas lidas na íntegra. Ramp, Mercury e Attio apareceram só em resumos de terceiros e não foram usadas como fonte.

| Referência | O que aproveitar |
| --- | --- |
| [Linear · Behind the latest design refresh](https://linear.app/now/behind-the-latest-design-refresh) | "Don't compete for attention you haven't earned" e "Structure should be felt not seen": hierarquia e menos separadores. A decisão do projeto foi ir além na presença de marca no menu |
| [Linear · How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui) | Expressão nos títulos por escala e peso, mantendo o texto de corpo sóbrio |
| [Carbon · Progress indicator](https://carbondesignsystem.com/components/progress-indicator/usage/) | Estado por forma e texto (verificado, meio cheio, contorno), rótulos curtos, disposição vertical quando possível |
| [Palantir Foundry · Application design best practices](https://palantir.com/docs/foundry/workshop/application-design-best-practices/) | Até 10 componentes por visão, 30 a 40% de espaço em branco, título da página como maior texto, estilo sombreado uma vez por página |

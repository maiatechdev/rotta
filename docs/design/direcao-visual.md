# Direção visual · Trajetória

Fonte da verdade: [design system](https://claude.ai/artifact/W9j5ErKDJmsR5aqeg4k56d) (versão 2 da identidade, escolhida em 29/11/2026) e a seção 6 do `CLAUDE.md`. Contexto de produto em `PRODUCT.md`.

## Decisões de 01/12/2026

| Tema | Decisão |
| --- | --- |
| Nome do estado de espera | **Aguardando aprovação** (o design system diz "Aguardando evidência") |
| Temas | Claro (padrão) e escuro |
| Stack | React. O design system foi corrigido em 03/12/2026 (citava Angular) |

## Assinatura "Rota" (decisão de 02/12/2026)

O chevron deixa de ser só logo e vira a forma do produto: tudo que é progresso é desenhado como trilho com posição. A direção foi definida em um `shape` com pesquisa de referências (ver `referencias.md`) e aprovada pelo responsável do projeto.

Regras que mudaram em relação à versão anterior desta direção:

- **Laranja:** até dois pontos por tela, o chevron do item ativo no menu e o ponto focal da tela (marcador "hoje" da rota). Só preenchimento, nunca texto, nunca em área grande.
- **Números de destaque:** podem usar tamanho de display (40 a 72 px), peso 700, algarismos tabulares (`.numero-display`).
- **Painel escuro:** raio de 16 px, no máximo um por tela (`PainelEscuro`), sem textura de fundo (o critique apontou que competia com os dados).
- **Menu lateral:** é o único lugar com textura de marca: chevrons cortados, discretos, no terço de baixo e rodapé com a próxima prestação de contas. O item ativo leva um chevron laranja cheio.

Componentes da assinatura: `RotaDeMarcos` (largura dos marcos com peso mínimo, marcador "hoje", bandeira da prestação de contas), `SegmentosChevron` (progresso em chevrons), `EscalaTRL` (1 a 9, atual e meta), `PassosDoEstado` (ciclo da entrega, na vertical) e `PainelEscuro`.

## Cores

Consumir sempre por variável CSS, definida em `src/styles/tokens.css`.

| Token | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `--azul-principal` | #0B1F44 | #0B1F44 | Menu lateral e cabeçalhos de destaque |
| `--on-azul-principal` | #FFFFFF | #FFFFFF | Texto e logo sobre o azul principal |
| `--surface` | #F5F7FA | #14171C | Fundo da página |
| `--surface-raised` | #FFFFFF | #1B1F26 | Cards, tabelas, painéis, modais |
| `--ink` | #0B1F44 | #E8EBF0 | Texto principal |
| `--ink-muted` | #475569 | #A3ACB9 | Texto secundário e metadados |
| `--cinza-escuro` | #334155 | #334155 | Estrutura e chevrons |
| `--line` | #E2E8F0 | #2C323C | Divisórias. Nunca como única borda de campo |
| `--line-strong` | #718096 | #78828F | Bordas de campos |
| `--azul-apoio` | #2563EB | #8CB2FF | Links, abas, foco, Em execução (azul como texto ou linha) |
| `--azul-preenchimento` | #2563EB | #2F6AE8 | Botão primário, marco selecionado, progresso, avatar do instituto (azul como preenchimento). Classe `bg-apoio-forte` |
| `--on-azul-apoio` | #FFFFFF | #FFFFFF | Texto sobre o azul de preenchimento |
| `--acento` | #F57C00 | #F57C00 | Só preenchimento. Um destaque por tela |
| `--acento-ink` | #B45309 | #F5B266 | Texto de Aguardando aprovação |
| `--aprovado` | #15803D | #5FD08A | Aprovada |
| `--atrasado` | #B91C1C | #FF8A8A | Atrasada, erros, ação destrutiva |

Regras:

- Texto sobre `--acento` usa `--azul-principal`. Nunca branco (contraste 2,7:1).
- **Tema padrão:** o claro, sempre, qualquer que seja o tema do sistema. O escuro só vale se a pessoa escolher pela lua, e a escolha fica guardada (decisão de 07/12/2026).
- **Escuro "Grafite"** (07/12/2026):
  - fundo grafite neutro;
  - menu no azul-marinho da marca, como no claro;
  - preenchimento no azul da marca com texto branco (4,8:1);
  - azul claro (#8CB2FF) só para texto e linha.

  O azul-marinho na tela inteira foi rejeitado na curadoria.
- A folha do relatório fica sempre clara, porque representa o papel.
- O contraste mínimo é 4,5:1. Os valores vêm do design system; a auditoria do impeccable confere nos dois temas.

## Estados de entrega

Todo selo tem rótulo em texto e ícone Lucide.

| Estado | Cor do texto | Ícone proposto |
| --- | --- | --- |
| Planejada | `--ink-muted` | `circle-dashed` |
| Em execução | `--azul-apoio` | `circle-dot` |
| Aguardando aprovação | `--acento-ink` | `clock` |
| Devolvida | `--ink`, borda `--line-strong` | `corner-up-left` |
| Aprovada | `--aprovado` | `circle-check` |
| Atrasada (calculada) | `--atrasado` | `triangle-alert` |

- A cor de **Devolvida** não está definida no design system nem no `CLAUDE.md`. É uma proposta, a confirmar.
- **Atrasada** não substitui o estado. A entrega mostra os dois selos, por exemplo "Em execução" e "Atrasada há 3 dias".

## Tipografia

Montserrat em tudo.

| Estilo | Tamanho / linha | Peso |
| --- | --- | --- |
| display | 48 / 56 px | 700 |
| título | 28 / 36 px | 700 |
| subtítulo | 20 / 28 px | 500 |
| corpo | 15 / 24 px | 400 |
| números | 15 / 24 px | 600, algarismos tabulares |
| pequeno | 13 / 20 px | 400 |
| rótulo | 12 / 16 px | 600 |

## Espaço e forma

- Espaçamento: 4, 8, 16 e 24 px (`--space-1`, `-2`, `-4`, `-6`).
- Raios: 4 px (selos), 8 px (botões, cards, campos), 16 px (painéis grandes).
- Bordas finas no lugar de sombras. Sombra só em menus flutuantes e modais.
- Um botão primário por tela.

## Elementos gráficos

- Chevron como gramática de progresso: rota de marcos, segmentos, passos do assistente, menu e tela de entrada (ver "Assinatura Rota").
- No máximo dois pontos laranja por composição.
- Logo: não mudar cores, não girar, sem sombra. Área de respiro igual à altura do triângulo.
- O logo negativo e os ícones do design system são recortes em baixa resolução. Servem para o protótipo; o produto final precisa de SVG.

## Movimento (decisão de 07/12/2026)

Movimento só como retorno de uma ação, sempre em CSS e sem pacote de animação.
- **Painel lateral:** aparece em fade de 200 ms e some em 150 ms, sem deslizar.
- **Troca de estado:** depois de enviar, aprovar ou devolver, o selo, o passo atual e o aviso aparecem em fade de 200 ms.
- **Hover:** troca de cor em 150 ms.
- **Carregamento:** o esqueleto pulsa.
- **Movimento reduzido** (`prefers-reduced-motion`): nada anima e o esqueleto fica parado.
- **Proibido:**
  - animação de entrada de página;
  - elementos que deslizam ao rolar;
  - números que contam;
  - ícones animados.

  Os chevrons da tela de entrada ficam parados.

## Componentes compartilhados previstos

Botão, selo de estado, card, tabela, linha do tempo de marcos, painel lateral, campo de upload, abas, estados de tela (carregando, vazio, erro). O uso de cada um será registrado em `componentes.md`.

## Anti-referências

Template genérico de dashboard; gradientes roxo e azul; cards com borda colorida na esquerda; três cards iguais centralizados; ícones de foguete, lâmpada ou cérebro; emojis; ilustrações 3D; glassmorphism; textos de marketing dentro do produto.

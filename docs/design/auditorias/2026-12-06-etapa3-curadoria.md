# Critique da Etapa 3: checklist da curadoria de 03/12

Data: 06/12/2026. Escopo: as telas tocadas pelos 9 itens do checklist. São elas o menu lateral (todas as telas), a Visão geral (T2), o Workspace (T4 e T7), a Entrega (T5) e Projetos (T3, pela escala de TRL). Tudo nos temas claro e escuro, a 1280 e 768 px.

## Como foi feito

- Capturas de todas as telas e estados, com os mesmos nomes de antes, em `docs/design/capturas/`. Analisei as capturas de T2, T4, T5 e T7 uma a uma.
- Roteiros de cada tela (t2 a t10, polish, completude, p1, p1b, rota) e o fluxo da demo de ponta a ponta. Todos passam.
- Teclado: 0 rotas sem foco visível.
- axe-core em 53 combinações: 0 violações.
- Detector do Impeccable no código: sem achados.

## Itens do checklist

Toda correção foi feita no componente. Nenhuma tela ganhou estilo próprio.

| Item | Componente | Resultado na captura |
|---|---|---|
| Chevrons no fundo do menu | `LayoutApp`, CSS | Menu liso, em azul de marca |
| Bloco de 61 dias no menu | `LayoutApp` | Saiu para todos os papéis; a contagem fica só na Visão geral |
| Painel escuro gigante na T2 | `FaixaPrestacao` | Cabeçalho de seção claro: "Prestação de contas EMBRAPII vence em **61 dias**", com o número em tamanho de título, a barra de aprovadas, o botão do relatório e a linha de marcos logo abaixo |
| Selo duplo | `SeloEntrega` | Um selo por entrega em todas as telas. Atrasada vence o estado, menos em Aguardando aprovação, em que a ação é da empresa |
| Chevron na Atividade recente | `ItemAtividade` | Sem ícone; o texto é link para a entrega |
| Cabeçalho escuro do Workspace | `CabecalhoProjeto` | Claro, com cerca de 160 px no lugar de um terço da tela. A linha do tempo de marcos é o primeiro bloco forte da página |
| "Participantes:" em texto | `GrupoAvatares` | Avatares com nome e papel no tooltip e no leitor de tela |
| "TRL 3 de 6" | `EscalaTRL` | "TRL 3, meta 6", na T3 e na T4 |
| Evidência sem ação | `ItemEvidencia` | O nome do arquivo é link, e há o botão "Abrir" |

**Correções que vieram junto:**
- O avatar do instituto usava a cor de fundo da página no tema escuro e sumia. Agora usa o azul de apoio, visível nos dois temas.
- O "1 entrega atrasada no portfólio" repetia a aba Atrasadas e saiu.

**Removidos do kit, para não voltarem:** `PainelEscuro`, o número de capa (`NumeroDestaque`), as variantes `painel` de `Botao`, `EscalaTRL`, `SegmentosChevron` e `RotaDeMarcos`, os tokens `--painel*` e a classe `padrao-chevrons`.

## O que ainda aparece nas telas (vai para a Etapa 4)

1. **Prazo dito duas vezes.** Na tabela do Workspace, o prazo aparece como "atrasada há 4 dias" e o selo diz "Atrasada há 4 dias". Na T5, aparece "venceu há 4 dias" ao lado do selo. Já estava na lista da Etapa 4 como variação de texto. A proposta é mostrar o prazo relativo só quando não há selo de atraso.
2. **Título do projeto em duas linhas a 1280 px.** O cabeçalho limita o título a 720 px, e o TRL e os avatares descem para a linha de baixo. A faixa continua compacta, mas não fica na mesma linha que o título.
3. **Classe de números com peso fixo.** A classe `numeros` define peso 600 fora das camadas do Tailwind, então ganha de `font-normal`. Por isso o tamanho do arquivo e algumas segundas linhas saem em negrito. A proposta é tirar o peso dessa classe e deixar o peso para cada componente.
4. Seguem valendo os itens já listados na auditoria da Etapa 2:
   - rota de marcos a 768 px sem sinal de rolagem;
   - selos empilhados em Projetos;
   - um botão primário por linha na home do Rafael;
   - folha do relatório no tema escuro;
   - coluna "Situação" e "Estado".

## Nota

Os itens do checklist ficaram resolvidos sem regressão de fluxo, teclado ou acessibilidade. Nas heurísticas, estética e minimalismo deve subir de 2 para 3, e consistência continua em 2 até a Etapa 4 alinhar os textos de prazo e de estado.

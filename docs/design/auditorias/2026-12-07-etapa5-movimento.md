# Critique da Etapa 5: movimento só como retorno

Data: 07/12/2026. Escopo: todas as telas, porque a troca de cor no hover vale para o produto inteiro. As telas que ganharam movimento próprio são T1, T5, T6, T10 (painel e aviso) e T4 (tooltip dos participantes).

## Regra

Movimento só como retorno de uma ação, em CSS e sem pacote de animação. Proibido:
- animação de entrada de página;
- elementos que deslizam ao rolar;
- números que contam;
- ícones animados.

## Antes

| Onde | Movimento | Problema |
|---|---|---|
| T1, `PainelMarca` | Os quatro chevrons entravam deslizando, em sequência, em 700 ms | Animação de entrada de página |
| T5, `Passos` | O passo atual crescia de 55% para 100% em 450 ms quando o estado mudava | Retorno certo, mas com escala e longo demais |
| `PainelLateral` | Abria e fechava sem transição | Sem retorno |
| `Aviso`, `SeloEstado` | Trocavam de uma vez | Sem retorno |
| Hover | Só o `Botao` tinha transição de cor | Inconsistente |
| Movimento reduzido | Tudo em 0,01 ms, sem limite de repetição | Um esqueleto sem `motion-reduce` piscaria |

## Depois

| Onde | Movimento |
|---|---|
| Tokens | `animate-aparece` (fade de 200 ms) e `animate-some` (fade de 150 ms), em `index.css` |
| `PainelLateral` | O painel e o fundo aparecem em fade de 200 ms e somem em 150 ms, sem deslizar. O Radix espera o fade antes de tirar o painel da página |
| `Aviso` | Entra em fade. Só aparece depois de uma ação |
| `SeloEstado` | Aparece em fade quando o estado muda com a tela aberta, por exemplo ao enviar, aprovar ou devolver. Ao abrir a página, nada anima (`useMudanca`) |
| `Passos` | O marcador do passo atual aparece em fade de 200 ms, sem escala |
| Tooltip dos participantes | Fade de 200 ms ao aparecer e 150 ms ao sair |
| Hover | Troca de cor em 150 ms em todo `a`, `button`, campo e aba |
| `PainelMarca` | Chevrons parados |
| Esqueleto | Continua pulsando; para com movimento reduzido |
| Movimento reduzido | Animações e transições em 0,01 ms, com uma repetição só |

## Verificação

**Roteiro novo `ver-movimento`:** 15 checagens no navegador, todas passando.
- A T1 e a T5 abrem sem nenhuma animação.
- O painel abre com fade de 200 ms, sem deslizar (sem `transform`).
- O painel fecha com fade de 150 ms e sai da página depois do fade.
- Ao enviar uma evidência, só três fades rodam: aviso, selo e passo.
- O link do menu e os botões trocam de cor em 150 ms.
- O esqueleto pulsa durante o carregamento.
- Com movimento reduzido, as animações ficam em 0,01 ms e o esqueleto fica parado.

**Regressão:**
- Os roteiros de todas as telas passam (t2 a t10, polish, completude, p1b e rota).
- O fluxo da demo passa de ponta a ponta.
- O `/kit` não tem erros e ganhou a amostra "Movimento de retorno", com um botão que avança o estado.
- Teclado: nenhuma rota sem foco visível.
- axe: 0 violações em 53 combinações.
- O detector do Impeccable não acha nada no código.
- As capturas foram refeitas com os mesmos nomes. Elas são estáticas, então o fade não aparece nelas. Para ver o movimento, use o `/kit` ou o fluxo da demo.

## Nota

| Heurística | Etapa 4 | Agora | Motivo |
|---|---|---|---|
| Visibilidade do estado | 4 | 4 | A troca de estado agora tem retorno visível, mas o selo e o aviso já mostravam o estado novo |
| Estética e minimalismo | 3 | 3 | A T1 perdeu a única animação decorativa |

O total continua **31/40**. A etapa tira movimento que não devia existir e acrescenta retorno discreto. Ela não muda a estrutura das telas.

## Ponto para a curadoria

Na T1, os chevrons parados deixam a tela mais quieta. Se a apresentação pedir algum movimento ali, a única opção dentro da regra seria um fade de 200 ms, e mesmo assim seria animação de entrada. A recomendação é deixar parado.

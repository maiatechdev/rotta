# Componentes

Todos em `src/components/`. A rota `/kit` (só em desenvolvimento, `npm run dev`) mostra cada um com estados e variações, nos temas claro e escuro.

## Regra

1. Uma tela (`src/features/*/<Tela>.tsx`) só compõe componentes. Ela pode usar classes de **disposição da página**: grade, colunas, espaço entre blocos, largura máxima, esconder em tela estreita (`grid`, `gap-*`, `mb-*`, `max-lg:hidden`).
2. Tela não escreve **estilo visual**: tamanho de texto, peso, cor, borda, fundo, raio ou sombra. Se precisar, o estilo vira componente ou variante de componente.
3. Faltou um componente: crie primeiro (átomo, molécula ou organismo), registre aqui e mostre no `/kit`. Só depois use na tela.
4. Uma mudança de regra visual acontece no componente e vale para todas as telas. Exemplo: o selo de entrega está só em `SeloEntrega`.
5. Componentes específicos de uma funcionalidade (painéis e formulários) ficam em `src/features/<dominio>/` e seguem as mesmas regras.

## Tokens

Cores e raios em `src/styles/tokens.css`. Azul como preenchimento usa `bg-apoio-forte` (`--azul-preenchimento`), com texto `text-on-apoio`. Azul como texto ou linha usa `text-apoio` e `border-apoio`. No claro os dois são iguais; no escuro, o preenchimento é o azul da marca e o texto é azul claro. Escala de tipografia em `src/styles/index.css`, como classes do Tailwind:

| Classe | Tamanho | Uso |
| --- | --- | --- |
| `text-display` | 48 px | Reservado (números grandes usam `TituloNumerico`) |
| `text-titulo` | 28 px | Título de página |
| `text-subtitulo` | 20 px, linha de 28 px | Subtítulos |
| `text-corpo` | 15 px | Texto corrido e campos |
| `text-pequeno` | 13 px | Notas, rótulos de campo, trilha |
| `text-rotulo` | 12 px, linha de 16 px | Segunda linha de célula, rótulo de indicador |

Um token novo de tamanho também entra na lista de `src/lib/cn.ts`. Se não entrar, o `cn` lê `text-rotulo` como cor e o apaga quando a mesma lista tem uma cor, como `text-apoio`.

**Movimento** (em `src/styles/index.css`): só retorno de uma ação, sempre em CSS.
- `animate-aparece`: fade de 200 ms, para algo que aparece.
- `animate-some`: fade de 150 ms, para algo que sai.
- Troca de cor em 150 ms no hover, em todo `a`, `button`, campo e aba.
- `useMudanca` (`src/lib/useMudanca.ts`) faz o fade só quando o valor muda com a tela aberta, nunca ao abrir a página.
- Com `prefers-reduced-motion`, tudo fica em 0,01 ms e o esqueleto para.
- A amostra está no `/kit`, em "Movimento de retorno".

Tamanhos fora da escala existem só dentro de componentes, com motivo no próprio arquivo: tabela (14 px), título do cartão de opção (17 px), número do título numérico (56 px) e posicionamento da tela de entrada (34 px).

## Átomos

| Componente | Arquivo | Para que serve | Usado em |
| --- | --- | --- | --- |
| `Botao`, `classesBotao` | `Botao.tsx` | Variantes primário, secundário, perigo e texto. `classesBotao` aplica o estilo a um `Link` | Todas |
| `BotaoAtalho` | `BotaoAtalho.tsx` | Atalho em lista: ação à esquerda, detalhe à direita | T1 |
| `SeloEstado` | `SeloEstado.tsx` | Estado de entrega, marco ou projeto, sempre com ícone e texto; cada estado tem o seu ícone ("Concluindo" usa o chevron, #40). Aparece em fade quando o estado muda com a tela aberta | Por meio de `SeloEntrega`, `StatusProjeto`, relatório |
| `LinkTexto` | `LinkTexto.tsx` | Link de navegação em texto, com alvo de 24 px | T2, T3, T4, listas |
| `TextoSecundario` | `TextoSecundario.tsx` | Segunda linha de célula, nota, data de evento. Tons secundário, principal e atrasado; alinhamento no fim para contadores | Todas |
| `TituloPagina` | `TituloPagina.tsx` | O h1 da página | `CabecalhoPagina`, T1 |
| `MensagemErro` | `MensagemErro.tsx` | Erro em texto, anunciado quando vem de uma ação | T1, T5, T6, T9, painel de nova entrega |
| `DataPrazo` | `DataPrazo.tsx` | Data com prazo relativo ("vence em 6 dias", "atrasada há 3 dias"). Não repete o atraso quando o selo já diz (`atrasoNoSelo`) | T2, T3, T4, T5, T8 |
| `Avatar` | `Avatar.tsx` | Iniciais em quadrado; instituto em azul de apoio (visível nos dois temas), empresa em contorno | T4, T10, `GrupoAvatares` |
| `BarraProgresso` | `BarraProgresso.tsx` | Progresso contínuo; o trilho vazio é uma linha fina `line-strong`, com 3:1 contra o fundo (#38); tom sobre fundo azul; decorativa quando o número está escrito | `RotaDeMarcos`, T6 |
| `SegmentosChevron` | `SegmentosChevron.tsx` | Progresso em chevrons para contagens pequenas; aceita pesos; o segmento cheio é o chevron, e o vazio, uma linha fina `line-strong` com 3:1 contra o fundo (#38) | T2, T3, T9 |
| `EscalaTRL` | `EscalaTRL.tsx` | TRL de 1 a 9 com atual e meta: "TRL 3, meta 6". Níveis vazios em contorno visível | T3, T4 |
| `MarcaChevron` | `MarcaChevron.tsx` | O chevron da marca como desenho (item ativo do menu) | `LayoutApp` |
| `Divisoria` | `Divisoria.tsx` | Linha fina entre dois blocos | T1 |
| `Campo`, `CampoTexto`, `Selecao`, `CampoUpload` | `Campo.tsx`, `CampoTexto.tsx`, `Selecao.tsx`, `CampoUpload.tsx` | Campos com rótulo visível, ajuda e erro ligados | T1, T3, T5, T6, T9, T10 |
| `formaChevron`, `TRIANGULO_ABAIXO` | `formas.ts` | As formas da marca, num lugar só | `RotaDeMarcos`, `SegmentosChevron`, `Passos` |

## Moléculas

| Componente | Arquivo | Para que serve | Usado em |
| --- | --- | --- | --- |
| `SeloEntrega` | `SeloEntrega.tsx` | **A única regra de selo de entrega:** um selo só. Atrasada vence o estado, menos em Aguardando aprovação | T2, T3, T4, T5, T8 |
| `StatusProjeto` | `StatusProjeto.tsx` | Um selo de status do projeto e as contagens em texto | T3 |
| `TituloSecao` | `TituloSecao.tsx` | Título de seção, subseção, rótulo ou coluna; contagem, ações e complemento | Todas |
| `Secao` | `Secao.tsx` | Bloco com título, sem caixa | T5 |
| `ColunaLateral` | `ColunaLateral.tsx` | Coluna de estado e ações, separada por linha fina, sem cartões; vem primeiro abaixo de 1024 px | T5 |
| `Trilha` | `Trilha.tsx` | "Projetos / projeto" | T5, T8, T9 |
| `TituloNumerico` | `NumeroDestaque.tsx` | Contagem como título | T3, T7 |
| `Aviso` | `Aviso.tsx` | Retorno de uma ação que deu certo (`role="status"`). Entra em fade | T3, T5, T10 |
| `Confirmacao` | `Confirmacao.tsx` | Segundo passo de uma ação que não se desfaz: pergunta com o objeto, resumo do que vai ser registrado, confirmar e voltar. Aparece no lugar dos botões, em fade; o foco vai para a pergunta; Esc volta | T5 (aprovar entrega, #34) |
| `Lista`, `ItemLista` | `Lista.tsx` | Listas abertas (linhas finas), densas, simples ou em cartão (só para itens clicáveis) | T2, T4, T5, T8 |
| `ItemEvidencia` | `ItemEvidencia.tsx` | Arquivo de evidência: nome como link e botão "Abrir" | T5 |
| `PreVisualizacao` | `PreVisualizacao.tsx` | PDF em quadro com borda fina ou imagem, no painel da evidência. O PDF fica fora da ordem do Tab, para o Esc continuar fechando o painel (#37) | T5 (`VerEvidencia`) |
| `ItemComentario` | `ItemComentario.tsx` | Comentário com autor e data | T5 |
| `ItemAtividade` | `ItemAtividade.tsx` | Evento da atividade recente, sem ícone; o texto é link quando há entrega | T2 |
| `IdentidadePessoa` | `IdentidadePessoa.tsx` | Avatar, nome e detalhe | T10 |
| `GrupoAvatares` | `GrupoAvatares.tsx` | Participantes em avatares, nome e papel no tooltip | `CabecalhoProjeto` (T4, T7) |
| `Passos` | `Passos.tsx` | Passos horizontais (assistente) ou verticais (ciclo da entrega). Substitui `PassosDoEstado`. O marcador do passo atual aparece em fade quando o estado muda | T5, T9 |
| `Cartao` | `Cartao.tsx` | Superfície com borda fina, com ou sem preenchimento | T5, T9 |
| `CartaoOpcao` | `CartaoOpcao.tsx` | Escolha única em cartão, com rádio nativo | T9 |
| `CartaoEntrega` | `CartaoEntrega.tsx` | Entrega no quadro por estado | T4 |
| `ListaDefinicao` | `ListaDefinicao.tsx` | Pares de rótulo e valor | T9 |
| `ResumoNumeros` | `ResumoNumeros.tsx` | Números em linha, sem caixa | T8 |
| `GrupoCampos` | `GrupoCampos.tsx` | `fieldset` com legenda visível ou só para leitor de tela | T9 |
| `Recolhivel` | `Recolhivel.tsx` | Conteúdo secundário em `details` | T3 |
| `BlocoAssinatura` | `BlocoAssinatura.tsx` | Quem aprovou e quando, no relatório; sem traço de assinatura desde a #40 | T8 |
| `Carregando`, `Vazio`, `VazioSecao`, `Erro`, `PorConsulta` | `EstadoTela.tsx` | Estados da tela, sem caixa. O erro diz o que falhou. `PorConsulta` aceita `contexto` (trilha e título) acima do erro e do vazio | Todas |
| `Abas` | `Abas.tsx` | Abas Radix com teclado | T2, T4 |
| `PainelLateral` | `PainelLateral.tsx` | Painel Radix: foco preso, Esc fecha, foco volta. Aparece e some em fade, sem deslizar | T5, T6, T10 |

## Organismos

| Componente | Arquivo | Para que serve | Usado em |
| --- | --- | --- | --- |
| `LayoutApp` | `LayoutApp.tsx` | Menu lateral liso (sem textura nem contagem de prazo), barra superior, tema | Todas após o login |
| `Tabela`, `Cabeca`, `Th`, `Linha`, `LinhaGrupo`, `Td` | `Tabela.tsx` | Tabela padrão (cartão) ou documento (relatório). `LinhaGrupo` agrupa linhas numa tabela só. `Td` tem `forte`, `numerico`, `semQuebra` e `larga` (no documento, abaixo de 1024 px, a célula desce com o nome da coluna) | T2, T3, T4, T8, T10 |
| `TabelaEntregas` | `TabelaEntregas.tsx` | A única tabela de entregas, com colunas configuráveis; a entrega devolvida mostra o motivo abaixo do nome (#40) | T2, T3, T4 |
| `ListaAprovacoes` | `ListaAprovacoes.tsx` | O que espera a decisão da empresa | T3 (Carlos), T7 |
| `RotaDeMarcos` | `RotaDeMarcos.tsx` | Marcos no tempo, "hoje" e prestação de contas. Abaixo de 1024 px vira lista vertical, sem rolagem lateral | T2, T4, T9 |
| `CabecalhoPagina` | `CabecalhoPagina.tsx` | Título, descrição e ações da página | Todas |
| `CabecalhoProjeto` | `CabecalhoProjeto.tsx` | Cabeçalho claro e compacto: título, dados, TRL e participantes | T4, T7 |
| `FaixaPrestacao` | `FaixaPrestacao.tsx` | Cabeçalho de seção claro da prestação de contas, com a linha de marcos | T2 |
| `PainelMarca` | `PainelMarca.tsx` | Lado da marca da tela de entrada. Chevrons parados | T1 |
| `FolhaDocumento`, `CabecalhoDocumento` | `FolhaDocumento.tsx`, `CabecalhoDocumento.tsx` | A folha do relatório, sempre clara, e o cabeçalho do documento | T8 |
| `NaoEncontrada` | `NaoEncontrada.tsx` | Página 404 | Rota desconhecida |

## Específicos de uma funcionalidade

Em `src/features/`: `SeletorPapel` (modo demonstração), `DecisaoDaEmpresa`, `RegistrarEvidencia`, `VerEvidencia` e `NovoComentario` (entrega), `NovaEntrega` (workspace), `ConvidarPessoa` (organização), `modelos.ts` (modelos de financiador do assistente).

## Exceções conhecidas

- `SeletorPapel` (modo demonstração) e a própria rota `/kit` têm estilo próprio no arquivo. Os dois existem só no protótipo e não vão para o MVP.
- A classe `numeros` só liga os algarismos tabulares. O peso é de cada componente: número de destaque em semibold, segunda linha em peso normal.

## Funções compartilhadas

`src/lib/pessoas.ts` (`nomeDe`, `primeiroNome`, `iniciais`), `src/lib/rotas.ts` (`caminhoProjeto`, `caminhoEntrega`) e `passosDaEntrega` em `src/domain/estados.ts`.

## Removidos na Etapa 2 (03/12/2026)

`PassosDoEstado` (virou `Passos`), `AguardandoSuaAprovacao` (virou `ListaAprovacoes`), `TabelaDeEntregas`, `TabelaPessoal` e a tabela de entregas do marco (viraram `TabelaEntregas`), `Monograma` (virou `Avatar`), `Secao` interno da Entrega, as cópias de `nomeDe`, `primeiroNome` e `caminhoEntrega`.

## Removidos na Etapa 3 (06/12/2026)

`PainelEscuro`, `NumeroDestaque` (o número de capa), a variante `painel` de `Botao`, `EscalaTRL`, `SegmentosChevron` e `RotaDeMarcos`, o rodapé de prestação de contas do menu e a classe `padrao-chevrons`. Saíram pela curadoria de 03/12: não usar de novo.

## Removidos na Etapa 4 (06/12/2026)

`PilhaSelos` (virou `StatusProjeto`), a opção `rotuloEstado` de `TabelaEntregas` (a coluna é sempre "Estado"), a opção `rotuloAtraso` de `DataPrazo` ("venceu há" não existe mais), o peso fixo da classe `numeros` e as classes `text-xs` e `text-xl` (trocadas pelos tokens).

## Removidos na Etapa 5 (07/12/2026)

As animações `entra` (chevrons da T1 entrando em sequência, 700 ms) e `assenta` (passo atual crescendo, 450 ms). Eram animação de entrada e movimento longo demais.

## Pendências de design

- O logo negativo (`rotta-logo-negativo.webp`) é um recorte em baixa resolução. `mix-blend-lighten` esconde a diferença de fundo. O produto final precisa de um SVG.

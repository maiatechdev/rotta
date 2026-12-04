# Componentes

Todos em `src/components/`. A rota `/kit` (só em desenvolvimento, `npm run dev`) mostra cada um com estados e variações, nos temas claro e escuro.

## Regra

1. Uma tela (`src/features/*/<Tela>.tsx`) só compõe componentes. Ela pode usar classes de **disposição da página**: grade, colunas, espaço entre blocos, largura máxima, esconder em tela estreita (`grid`, `gap-*`, `mb-*`, `max-lg:hidden`).
2. Tela não escreve **estilo visual**: tamanho de texto, peso, cor, borda, fundo, raio ou sombra. Se precisar, o estilo vira componente ou variante de componente.
3. Faltou um componente: crie primeiro (átomo, molécula ou organismo), registre aqui e mostre no `/kit`. Só depois use na tela.
4. Uma mudança de regra visual acontece no componente e vale para todas as telas. Exemplo: o selo de entrega está só em `SeloEntrega`.
5. Componentes específicos de uma funcionalidade (painéis e formulários) ficam em `src/features/<dominio>/` e seguem as mesmas regras.

## Tokens

Cores e raios em `src/styles/tokens.css`. Escala de tipografia em `src/styles/index.css`, como classes do Tailwind:

| Classe | Tamanho | Uso |
| --- | --- | --- |
| `text-display` | 48 px | Reservado (o número da capa usa `NumeroDestaque`) |
| `text-titulo` | 28 px | Título de página |
| `text-subtitulo` | 20 px | Subtítulos |
| `text-corpo` | 15 px | Texto corrido e campos |
| `text-pequeno` | 13 px | Notas, rótulos de campo, trilha |
| `text-rotulo` | 12 px | Segunda linha de célula, rótulo de indicador |

Tamanhos fora da escala existem só dentro de componentes, com motivo no próprio arquivo: tabela (14 px), título do cartão de opção (17 px), números de destaque (40, 56 e 72 px), título do cabeçalho do projeto (32 px) e posicionamento da tela de entrada (34 px).

## Átomos

| Componente | Arquivo | Para que serve | Usado em |
| --- | --- | --- | --- |
| `Botao`, `classesBotao` | `Botao.tsx` | Variantes primário, secundário, perigo, texto e painel (contorno sobre fundo escuro). `classesBotao` aplica o estilo a um `Link` | Todas |
| `SeloEstado` | `SeloEstado.tsx` | Estado de entrega, marco ou projeto, sempre com ícone e texto | Por meio de `SeloEntrega`, `PilhaSelos`, relatório |
| `LinkTexto` | `LinkTexto.tsx` | Link de navegação em texto, com alvo de 24 px | T2, T3, T4, listas |
| `TextoSecundario` | `TextoSecundario.tsx` | Segunda linha de célula, nota, data de evento. Tons secundário, principal e atrasado; alinhamento no fim para contadores | Todas |
| `TituloPagina` | `TituloPagina.tsx` | O h1 da página | `CabecalhoPagina`, T1 |
| `MensagemErro` | `MensagemErro.tsx` | Erro em texto, anunciado quando vem de uma ação | T1, T5, T6, T9, painel de nova entrega |
| `DataPrazo` | `DataPrazo.tsx` | Data com prazo relativo ("vence em 6 dias", "atrasada há 3 dias") | T2, T3, T4, T5, T8 |
| `Avatar` | `Avatar.tsx` | Iniciais em quadrado; instituto em azul, empresa em contorno | T10, `GrupoAvatares` |
| `BarraProgresso` | `BarraProgresso.tsx` | Progresso contínuo; tom sobre fundo azul; decorativa quando o número está escrito | `RotaDeMarcos`, T6 |
| `SegmentosChevron` | `SegmentosChevron.tsx` | Progresso em chevrons para contagens pequenas; aceita pesos | T2, T3, T9 |
| `EscalaTRL` | `EscalaTRL.tsx` | TRL de 1 a 9 com atual e meta | T3, T4 |
| `MarcaChevron` | `MarcaChevron.tsx` | O chevron da marca como desenho (item ativo do menu) | `LayoutApp` |
| `Divisoria` | `Divisoria.tsx` | Linha fina entre dois blocos | T1 |
| `Campo`, `CampoTexto`, `Selecao`, `CampoUpload` | `Campo.tsx`, `CampoTexto.tsx`, `Selecao.tsx`, `CampoUpload.tsx` | Campos com rótulo visível, ajuda e erro ligados | T1, T3, T5, T6, T9, T10 |
| `formaChevron`, `TRIANGULO_ABAIXO` | `formas.ts` | As formas da marca, num lugar só | `RotaDeMarcos`, `SegmentosChevron`, `Passos` |

## Moléculas

| Componente | Arquivo | Para que serve | Usado em |
| --- | --- | --- | --- |
| `SeloEntrega` | `SeloEntrega.tsx` | **A única regra de selo de entrega.** Hoje mostra estado e atraso; muda só aqui | T2, T3, T4, T5, T8 |
| `PilhaSelos` | `PilhaSelos.tsx` | Selos de um projeto, um abaixo do outro | T3 |
| `TituloSecao` | `TituloSecao.tsx` | Título de seção, subseção, rótulo ou coluna; contagem, ações e complemento | Todas |
| `Secao` | `Secao.tsx` | Bloco com título, sem caixa | T5 |
| `Trilha` | `Trilha.tsx` | "Projetos / projeto" | T5, T8, T9 |
| `TituloNumerico`, `NumeroDestaque` | `NumeroDestaque.tsx` | Contagem como título; número de destaque com unidade | T3, T4, `FaixaPrestacao`, `LayoutApp` |
| `Aviso` | `Aviso.tsx` | Retorno de uma ação que deu certo (`role="status"`) | T3, T5, T10 |
| `Lista`, `ItemLista` | `Lista.tsx` | Listas em cartão, abertas, densas ou simples | T2, T4, T5, T8 |
| `ItemEvidencia` | `ItemEvidencia.tsx` | Arquivo de evidência com a ação de abrir | T5 |
| `PreVisualizacao` | `PreVisualizacao.tsx` | PDF em quadro com borda fina ou imagem, no painel da evidência | T5 (`VerEvidencia`) |
| `ItemComentario` | `ItemComentario.tsx` | Comentário com autor e data | T5 |
| `ItemAtividade` | `ItemAtividade.tsx` | Evento da atividade recente | T2 |
| `IdentidadePessoa` | `IdentidadePessoa.tsx` | Avatar, nome e detalhe | T10 |
| `GrupoAvatares` | `GrupoAvatares.tsx` | Participantes em avatares, nome e papel no tooltip | Pronto para a Etapa 3 (T4) |
| `Passos` | `Passos.tsx` | Passos horizontais (assistente) ou verticais (ciclo da entrega). Substitui `PassosDoEstado` | T5, T9 |
| `Cartao` | `Cartao.tsx` | Superfície com borda fina, com ou sem preenchimento | T5, T9 |
| `CartaoOpcao` | `CartaoOpcao.tsx` | Escolha única em cartão, com rádio nativo | T9 |
| `CartaoEntrega` | `CartaoEntrega.tsx` | Entrega no quadro por estado | T4 |
| `ListaDefinicao` | `ListaDefinicao.tsx` | Pares de rótulo e valor | T9 |
| `ResumoNumeros` | `ResumoNumeros.tsx` | Números em linha, sem caixa | T8 |
| `GrupoCampos` | `GrupoCampos.tsx` | `fieldset` com legenda visível ou só para leitor de tela | T9 |
| `Recolhivel` | `Recolhivel.tsx` | Conteúdo secundário em `details` | T3 |
| `BlocoAssinatura` | `BlocoAssinatura.tsx` | Linha de quem aprovou, no relatório | T8 |
| `Carregando`, `Vazio`, `VazioSecao`, `Erro`, `PorConsulta` | `EstadoTela.tsx` | Estados da tela; `VazioSecao` para uma seção sem itens | Todas |
| `Abas` | `Abas.tsx` | Abas Radix com teclado | T2, T4 |
| `PainelLateral` | `PainelLateral.tsx` | Painel Radix: foco preso, Esc fecha, foco volta | T5, T6, T10 |

## Organismos

| Componente | Arquivo | Para que serve | Usado em |
| --- | --- | --- | --- |
| `LayoutApp` | `LayoutApp.tsx` | Menu lateral, barra superior, tema | Todas após o login |
| `Tabela`, `Cabeca`, `Th`, `Linha`, `Td` | `Tabela.tsx` | Tabela padrão (cartão) ou documento (relatório). `Td` tem `forte`, `numerico` e `semQuebra` | T2, T3, T4, T8, T10 |
| `TabelaEntregas` | `TabelaEntregas.tsx` | A única tabela de entregas, com colunas configuráveis | T2, T3, T4 |
| `ListaAprovacoes` | `ListaAprovacoes.tsx` | O que espera a decisão da empresa | T3 (Carlos), T7 |
| `RotaDeMarcos` | `RotaDeMarcos.tsx` | Marcos no tempo, "hoje" e prestação de contas | T2, T4, T9 |
| `CabecalhoPagina` | `CabecalhoPagina.tsx` | Título, descrição e ações da página | Todas |
| `CabecalhoProjeto` | `CabecalhoProjeto.tsx` | Cabeçalho do projeto. Na Etapa 3, a curadoria troca o desenho só aqui | T4, T7 |
| `FaixaPrestacao` | `FaixaPrestacao.tsx` | Destaque da prestação de contas da gestora. Na Etapa 3, muda só aqui | T2 |
| `PainelMarca` | `PainelMarca.tsx` | Lado da marca da tela de entrada | T1 |
| `FolhaDocumento`, `CabecalhoDocumento` | `FolhaDocumento.tsx`, `CabecalhoDocumento.tsx` | A folha do relatório e o cabeçalho do documento | T8 |
| `NaoEncontrada` | `NaoEncontrada.tsx` | Página 404 | Rota desconhecida |
| `PainelEscuro` | `PainelEscuro.tsx` | Painel escuro de destaque. Sai na Etapa 3 (guardrail de AI slop) | `CabecalhoProjeto`, `FaixaPrestacao` |

## Específicos de uma funcionalidade

Em `src/features/`: `SeletorPapel` (modo demonstração), `DecisaoDaEmpresa`, `RegistrarEvidencia`, `VerEvidencia` e `NovoComentario` (entrega), `NovaEntrega` (workspace), `ConvidarPessoa` (organização), `modelos.ts` (modelos de financiador do assistente).

## Exceções conhecidas

- `SeletorPapel` (modo demonstração) e a própria rota `/kit` têm estilo próprio no arquivo. Os dois existem só no protótipo e não vão para o MVP.
- Vários componentes usam `text-xs` e `text-xl` do Tailwind, que têm o mesmo tamanho de `text-rotulo` e `text-subtitulo`, mas trazem altura de linha própria. A troca muda a altura das linhas e fica para a Etapa 4, com captura antes e depois. `NumeroDestaque` usa `text-2xl` (24 px) na unidade do número grande.

## Funções compartilhadas

`src/lib/pessoas.ts` (`nomeDe`, `primeiroNome`, `iniciais`), `src/lib/rotas.ts` (`caminhoProjeto`, `caminhoEntrega`) e `passosDaEntrega` em `src/domain/estados.ts`.

## Removidos na Etapa 2 (03/12/2026)

`PassosDoEstado` (virou `Passos`), `AguardandoSuaAprovacao` (virou `ListaAprovacoes`), `TabelaDeEntregas`, `TabelaPessoal` e a tabela de entregas do marco (viraram `TabelaEntregas`), `Monograma` (virou `Avatar`), `Secao` interno da Entrega, as cópias de `nomeDe`, `primeiroNome` e `caminhoEntrega`.

## Pendências de design

- O logo negativo (`rotta-logo-negativo.webp`) é um recorte em baixa resolução. `mix-blend-lighten` esconde a diferença de fundo. O produto final precisa de um SVG.

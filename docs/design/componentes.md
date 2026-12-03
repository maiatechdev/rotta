# Componentes compartilhados

Todos em `src/components/`. Cada componente novo entra aqui com o lugar onde é usado.

| Componente | Arquivo | Para que serve | Usado em |
| --- | --- | --- | --- |
| `Botao`, `classesBotao` | `Botao.tsx` | Botão com variantes primário, secundário, perigo e texto. `classesBotao` aplica o mesmo estilo a um `<Link>` | Todas as telas |
| `SeloEstado` | `SeloEstado.tsx` | Estado de entrega ou marco, sempre com ícone e texto. Aceita rótulo próprio ("Atrasada há 4 dias") | T2, T3, T4, T5, T7, T8 |
| `Cartao` | `Cartao.tsx` | Superfície elevada com borda fina | Todas as telas |
| `BarraProgresso` | `BarraProgresso.tsx` | Progresso de marcos e entregas, com papel `progressbar` | T3, T4 |
| `CabecalhoPagina` | `CabecalhoPagina.tsx` | Título, descrição e ações da página | Todas as telas |
| `Carregando`, `Vazio`, `Erro`, `PorConsulta` | `EstadoTela.tsx` | Os três estados obrigatórios. `PorConsulta` resolve os três a partir de uma consulta do TanStack Query | Todas as telas com dados |
| `LayoutApp` | `LayoutApp.tsx` | Menu lateral, barra superior e alternância de tema | Todas as telas após o login |
| `Campo`, `CampoTexto` | `Campo.tsx`, `CampoTexto.tsx` | Campo de texto e área de texto com rótulo visível, ajuda e erro ligados ao campo | T1, T5, T6 |
| `Abas` | `Abas.tsx` | Abas Radix, com setas, Home e End | T4, T7 |
| `Tabela`, `Cabeca`, `Th`, `Linha`, `Td` | `Tabela.tsx` | Tabela densa em cartão, com legenda para leitor de tela | T4, T7 |
| `LinhaDoTempoMarcos` | `LinhaDoTempoMarcos.tsx` | Marcos em chevrons de mesma largura; o selecionado filtra as entregas | T4, T7 |
| `PainelLateral` | `PainelLateral.tsx` | Painel que desliza da direita (Radix Dialog): foco preso, Esc fecha, foco volta a quem abriu | T6 |
| `CampoUpload` | `CampoUpload.tsx` | Arrastar arquivo ou clicar, com o input real focável por teclado | T6 |
| `TelaPendente` | `TelaPendente.tsx` | Marcador temporário de tela ainda não construída | Sai a cada issue concluída |

`Selecao` (filtro em lista suspensa nativa, com rótulo visível) é usado na T3. `SeloEstado` aceita também o status do projeto (Planejado, Em execução, Concluindo, Concluído).

O assistente de novo projeto (`NovoProjeto`) e seus modelos de financiador (`modelos.ts`) ficam em `src/features/projetos/`.

`Selecao` também serve a formulários (sem a opção vazia). O painel de convite (`ConvidarPessoa`) fica em `src/features/organizacao/`.

## Assinatura "Rota"

`PainelEscuro` (Visão geral e capa do Workspace), `RotaDeMarcos` (Workspace, Visão geral e pré-visualização do Novo projeto), `SegmentosChevron` (Visão geral e Projetos), `EscalaTRL` (Workspace e Projetos) e `PassosDoEstado` (Entrega). `LinhaDoTempoMarcos` foi substituída por `RotaDeMarcos`.

## Específicos de uma tela

`SeletorPapel` (modo demonstração), `AguardandoSuaAprovacao` (T7), `DecisaoDaEmpresa` (T5) e `RegistrarEvidencia` (T6) ficam em `src/features/`.
nTambém em `src/features/`: `VerEvidencia` e `NovoComentario` (entrega) e `NovaEntrega` (workspace). `NaoEncontrada` fica em `src/components/`.

## Pendências de design

- O logo negativo (`rotta-logo-negativo.png`) é um recorte em baixa resolução. Hoje `mix-blend-lighten` esconde a diferença de fundo, mas deixa o triângulo um pouco mais claro. O produto final precisa de um SVG.
- A cor do selo "Devolvida" é uma proposta, aprovada em 01/12/2026.

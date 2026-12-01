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
| `TelaPendente` | `TelaPendente.tsx` | Marcador temporário de tela ainda não construída | Sai a cada issue concluída |

## Ainda por criar

Tabela, linha do tempo de marcos, painel lateral e campo de upload. Entram junto com as telas que os usam (T4, T6).

## Pendências de design

- O logo negativo (`rotta-logo-negativo.png`) é um recorte em baixa resolução e tem um fundo levemente diferente do azul do menu. O produto final precisa de um SVG.
- A cor do selo "Devolvida" é uma proposta, aprovada em 01/12/2026.

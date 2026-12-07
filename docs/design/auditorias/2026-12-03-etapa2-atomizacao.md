# Critique da Etapa 2: atomização do kit

Data: 03/12/2026. Escopo: todas as telas alteradas na Etapa 2 (T1 a T10) e a rota `/kit`, nos três papéis, em tema claro e escuro, a 1280 e 768 px.

## Como foi feito

- **Avaliação A (design):** um agente isolado percorreu as telas e o fluxo da demo inteiro numa sessão só, sem recarregar a página, e avaliou com as heurísticas de Nielsen, a consistência do kit e os guardrails de `docs/design/ai-slop/README.md`.
- **Avaliação B (evidência):** outro agente isolado rodou o detector do Impeccable no código e em 52 páginas renderizadas (13 telas × 2 larguras × 2 temas). Também mediu contraste, alvos de toque, laranja por tela e rolagem, e levantou todas as classes visuais em `src/features`.
- **Roteiros próprios:** fluxo da demo, roteiros de cada tela, teclado e axe-core em 53 combinações.

## Resultado do fluxo

O fluxo da seção 5 roda de ponta a ponta:
1. Marina vê a prestação de contas em 61 dias.
2. Rafael registra a evidência.
3. Carlos abre o arquivo e aprova com comentário.
4. O marco 2 vai para 1 de 2.
5. O relatório mostra a evidência, a aprovação e o atraso.

## Heurísticas de Nielsen

| # | Heurística | Nota | Motivo |
|---|---|---|---|
| 1 | Visibilidade do estado | 3 | A rota de marcos esconde dados a 768 px sem sinal de rolagem |
| 2 | Linguagem do mundo real | 3 | Mistura "venceu há" com "atrasada há" e "TRL 3 de 6" com "TRL 3, meta 6" |
| 3 | Controle e liberdade | 3 | Aprovar não tem como desfazer |
| 4 | Consistência | 2 | Variações de texto e formato (lista abaixo) |
| 5 | Prevenção de erros | 2 | Aprovar é um clique só; dois campos de comentário na T5 |
| 6 | Reconhecer em vez de lembrar | 3 | Ações visíveis, selos com texto |
| 7 | Flexibilidade e eficiência | 2 | Teclado funciona; sem atalhos nem ações em lote |
| 8 | Estética e minimalismo | 2 | Painéis escuros, selos duplos, textura do menu |
| 9 | Recuperação de erros | 3 | Mensagens dizem o que fazer; o vazio da T8 não tem ação |
| 10 | Ajuda e documentação | 2 | Só textos dentro das telas |
| | **Total** | **25/40** | Aceitável, precisa de trabalho |

A nota baixa em estética e consistência vem quase toda dos itens da curadoria de 03/12, que a Etapa 3 resolve.

## Detector do Impeccable

- **No código:** `detect src` não encontra nada. As regras de elemento só rodam na página renderizada.
- **Nas 52 páginas renderizadas:**
  - `overused-font` (Montserrat) é falso positivo: é a fonte exigida.
  - `nested-cards` aparece só no `/kit` e é a moldura de tema da amostra.
  - `edge-flush-cards` aparece na rota de marcos a 768 px e confirma um problema real: a rota rola sem nenhum sinal de que há mais conteúdo.
- **Medidas iguais nas 52 páginas:**
  - nenhum erro de console;
  - nenhuma rolagem horizontal da página;
  - nenhuma falha de contraste de texto;
  - nenhuma sobreposição de texto;
  - no máximo 2 elementos laranja por tela.

## Corrigido antes de fechar a etapa

Os dois critiques acharam estilo visual que ainda sobrava dentro de telas, o que fere a regra da Etapa 2. Foi movido para componentes:

| Onde estava | Virou |
|---|---|
| `Entrar.tsx`: h1 com classes próprias | átomo novo `TituloPagina`, usado também por `CabecalhoPagina` |
| `RegistrarEvidencia.tsx`: contador com `text-right` | `TextoSecundario alinhar="fim"` |
| `Relatorio.tsx`: período com `font-normal` | `TextoSecundario` em linha |
| `VerEvidencia.tsx`: iframe com borda | molécula nova `PreVisualizacao` (PDF ou imagem) |

Ficam como exceção registrada em `componentes.md`: `SeletorPapel` e a rota `/kit`, que só existem no protótipo.

## Para a Etapa 3 (checklist da curadoria de 03/12)

Os achados batem com o checklist. A correção de cada um fica num componente só:

| Achado | Componente |
|---|---|
| Selo duplo e contraditório ("Aguardando aprovação" junto com "Atrasada há 4 dias"). Aparece em T2, T3, T4, T5 e no relatório, não só na T2 | `SeloEntrega` |
| Cabeçalho escuro do Workspace; "Participantes:" em texto | `CabecalhoProjeto`, `GrupoAvatares` |
| Painel gigante de 61 dias na Visão geral, que repete a aba Atrasadas | `FaixaPrestacao` |
| Chevrons no fundo do menu e bloco de 61 dias no rodapé | `LayoutApp` |
| Setas nos itens de atividade, que não são clicáveis | `ItemAtividade` |
| "TRL 3 de 6", também na T3 | `EscalaTRL` |
| Nome do arquivo da evidência ainda não é link | `ItemEvidencia` |
| Avatar do instituto some no tema escuro (fundo igual ao da página). Precisa ser corrigido antes de usar `GrupoAvatares` no cabeçalho | `Avatar` |

## Para a Etapa 4 (varredura), com proposta antes de aplicar

**Problemas novos:**
1. **Rota de marcos a 768 px** corta o marco 4 e o rótulo da prestação de contas, sem sinal de rolagem (`RotaDeMarcos`).
2. **Até 3 selos empilhados** na coluna Status de Projetos (`PilhaSelos`).
3. **Um botão primário por linha** em "entregas para fazer agora", na home do Rafael.
4. **Cartão em objeto que não é clicável** na T5: Situação, Ações, evidências, comentários e Histórico.
5. **Folha do relatório no tema escuro:** o logo JPG aparece num retângulo branco. Proposta: a folha fica sempre clara, porque representa o papel.
6. **Tabelas do relatório a 768 px** cortam colunas sem sinal de rolagem.

**Variações de texto:**
7. A coluna de estado se chama "Situação" na T2 e "Estado" na T4.
8. O prazo vencido aparece como "venceu há" e como "atrasada há".
9. Dois contextos de prazo são montados à mão, em `Projetos.tsx` e `Workspace.tsx`, em vez de usar `DataPrazo`.

**Acabamentos:**
10. "Entrar como Rafael" quebra em duas linhas na T1.
11. O título do assistente mostra contorno de foco ao abrir.
12. A barra superior quebra a 768 px por causa do cargo longo.
13. Na T5 do Carlos a 768 px, "Aprovar entrega" fica no fim da página.
14. A 404 e alguns estados de erro e vazio não têm o cabeçalho da página.
15. Pontos vazios do TRL quase invisíveis (1,23:1). Eles são decorativos e o número está escrito, mas o desenho perde sentido.

**Escala de tipografia:**
16. `text-xs` e `text-xl` do Tailwind nos componentes, no lugar dos tokens. A troca muda a altura de linha, então precisa de captura antes e depois.

## Acessibilidade e teclado

Ver o diário de 03/12 para o resultado final do axe e do percurso por teclado depois das correções.

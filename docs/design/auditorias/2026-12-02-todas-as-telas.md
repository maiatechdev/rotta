# Auditoria final de design: T1 a T10

Data: 02/12/2026. Escopo: as 10 telas do protótipo, nos três papéis, em tema claro e escuro, a 1280 px e 768 px, com os estados carregando, vazio e erro.

## Como foi medido

- **Acessibilidade:** axe-core 4.10.2 (regras WCAG 2.0, 2.1 e 2.2 nível A e AA, mais boas práticas) em 53 combinações de tela, papel, tema, largura e estado, incluindo os dois painéis laterais (registrar evidência e convidar pessoa) e os três passos do assistente de novo projeto.
- **Teclado:** percurso com Tab em 8 telas, nos dois temas: toda parada de foco tem contorno visível.
- **Detector do Impeccable:** `impeccable detect src` sem achados.
- **Desempenho:** `vite build`.
- **Tokens:** busca por cores escritas direto no código: nenhuma.
- **Regressão:** os roteiros de verificação de cada tela foram rodados de novo depois das correções.

Limites: axe cobre só parte dos critérios do WCAG. Não houve teste manual com leitor de tela nem em celular real, e abaixo de 768 px não foi medido (celular não é prioridade nesta fase). A auditoria não inclui o `/impeccable critique` nem o `polish`; ficam pendentes.

## Nota de saúde

| # | Dimensão | Nota | Achado principal |
|---|----------|------|------------------|
| 1 | Acessibilidade | 3 | Dois problemas sérios encontrados e corrigidos; falta teste manual com leitor de tela |
| 2 | Desempenho | 2 | Pacote de 1,06 MB (360 kB comprimido) sem divisão por rota; logo PNG de 234 kB |
| 3 | Temas | 4 | Nenhuma cor fora dos tokens; contraste do tema escuro sem violações |
| 4 | Responsivo | 3 | Sem rolagem horizontal da página a 768 px; abaixo disso não medido |
| 5 | Integridade da implementação | 4 | Detector limpo; componentes e vocabulário próprios do produto |
| **Total** | | **16/20** | **Bom** |

## Veredito de integridade

Aprovado. A interface usa só os tokens da direção Trajetória, o vocabulário do glossário (marco, entrega, evidência, prestação de contas), estados sempre com texto e ícone, e componentes compartilhados em vez de variações por tela. Nenhuma anti-referência do CLAUDE.md apareceu (sem gradiente, sem card com borda colorida na lateral, sem emoji, sem texto de marketing no produto).

## Resumo

- Achados: 9 (0 P0, 2 P1, 3 P2 corrigidos, 2 P2 abertos, 2 P3).
- Corrigidos nesta rodada: os 2 P1 e 3 P2. Axe passou de 1 a 2 violações por tela para **0 violações nas 53 combinações**.
- Abertos: pacote grande e logo pesado (P2) e duas observações P3.

## Achados

### P1 (corrigidos)

**[P1] Alvos de toque pequenos em links de lista**
- Onde: links de entrega e de histórico em `Workspace.tsx` e `VisaoGeral.tsx`.
- Impacto: links de 18 px de altura, abaixo dos 24 px mínimos.
- Padrão: WCAG 2.2, critério 2.5.8 (AA).
- Correção: `inline-block py-[3px]` nos links, que chegam a 24 px.

**[P1] Tabelas com rolagem horizontal sem acesso por teclado**
- Onde: `Tabela.tsx` e tabela por marco em `Relatorio.tsx`, a 768 px.
- Impacto: quem usa só teclado não consegue rolar a tabela para ver as colunas cortadas.
- Padrão: WCAG 2.1.1 (A).
- Correção: o contêiner agora é `role="region"`, com nome e `tabIndex={0}`.

### P2 (corrigidos)

**[P2] Barra superior e painel de marca fora de marcos de página**
- Onde: `LayoutApp.tsx` (seletor "Modo demonstração" e usuário) e `Entrar.tsx` (logo e tagline).
- Correção: a barra virou `<header>` e o painel de marca virou `<aside>`.

**[P2] Telas de erro e vazio sem título de nível 1**
- Onde: `Workspace`, `Relatorio` e `Entrega` quando a consulta falha ou vem vazia.
- Correção: `PorConsulta` ganhou `tituloDePagina`, que faz o estado de erro ou vazio virar o `h1`.

**[P2] Marcos de página com o mesmo nome (introduzido pela correção do P1 e corrigido na hora)**
- Onde: "Próximos prazos" na Visão geral e "Convites pendentes" na Organização.
- Correção: as legendas das tabelas receberam nomes distintos.

### P2 (abertos)

**[P2] Pacote de JavaScript de 1,06 MB (360 kB comprimido)**
- Onde: `src/App.tsx` carrega todas as rotas de uma vez; o pacote inclui MSW e os dados fictícios, necessários no protótipo.
- Impacto: primeira carga lenta em rede ruim, mesmo no link da demonstração.
- Recomendação: `React.lazy` por rota (Relatório, Novo projeto e Organização primeiro) e MSW carregado só quando preciso.
- Comando: `/impeccable optimize`.

**[P2] Logo negativo em PNG de 234 kB**
- Onde: `src/assets/brand/rotta-logo-negativo.png`, recorte em baixa resolução. Já era pendência de design registrada.
- Recomendação: pedir o SVG oficial e substituir o `mix-blend-lighten`.
- Comando: `/impeccable polish`.

### P3

- **[P3] Movimento reduzido global:** `index.css` zera a duração de todas as animações. Hoje só afeta o esqueleto de carregamento (que agora também usa `motion-reduce:animate-none`) e a abertura dos painéis, sem perda de informação. Trocar por regra específica se entrarem mais animações.
- **[P3] Avisos do oxlint:** 4 avisos antigos (`only-export-components` e `incompatible-library`), sem efeito no usuário.

## Padrões sistêmicos

- Os problemas vinham de poucos componentes compartilhados (`Tabela`, `PorConsulta`, `LayoutApp`), então cada correção valeu para várias telas. A manutenção dos componentes compartilhados rende mais que o ajuste tela a tela.
- Ao adicionar nome a uma região (`aria-label`), conferir se ele repete o título da seção ao redor.

## O que está bom

- Contraste: nenhum problema nos dois temas, inclusive para o texto do selo "Aguardando aprovação" (`--acento-ink`) e o tema escuro.
- Foco visível em todas as paradas de teclado, painéis laterais prendem e devolvem o foco, Esc fecha.
- Formulários com rótulo visível, erro ligado ao campo e mensagem que diz o que fazer.
- Nenhuma cor fora dos tokens; o relatório imprime sempre no tema claro.
- Zero sobreposição de conteúdo em tabelas a 1280, 1024 e 768 px.

## Próximos passos recomendados

1. `/impeccable optimize`: dividir o pacote por rota.
2. `/impeccable polish`: trocar o logo por SVG e revisar os detalhes finais.
3. `/impeccable critique`: revisão de UX com as duas avaliações independentes (não rodada nesta auditoria).
4. Repetir esta auditoria depois da publicação, no link final.

## Atualização (02/12/2026): P2 de desempenho tratados

Telas separadas por rota, MSW em pacote à parte e logo em WebP de 420 px. Pacote principal de 1.061 kB para 429 kB (359,5 kB para 138 kB comprimido); logo de 234 kB para 6,7 kB. O SVG oficial do logo continua pendente. Axe segue com 0 violações nas 53 combinações.

## Atualização (02/12/2026): critique e polish

Critique dual-agent: 27/40 (Aceitável). Polish aplicou todos os P1 e P2: home por papel, menu em trilho abaixo de 1024 px, relatório com motivo da devolução e aprovação em atraso, erro e carregando por tela, contraste do selo a 768 px. Axe segue com 0 violações nas 53 combinações. Pendentes: P3 da Visão geral e confirmação ao aprovar.

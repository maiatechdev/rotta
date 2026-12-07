# Etapa 4: varredura contra os guardrails (proposta)

Data: 06/12/2026. Escopo: T1 a T10 e a página 404, com os estados carregando, vazio e erro, nos temas claro e escuro, a 1280 e 768 px. A fonte são as 59 capturas de `docs/design/capturas/`, todas vistas uma a uma, mais os achados da auditoria da Etapa 2 que ainda não foram resolvidos.

Cada item diz o problema, onde aparece, a correção proposta e o componente que muda. O humano aprovou tudo em 06/12/2026, e tudo foi aplicado. O resultado está em `2026-12-06-etapa4-resultado.md`.

## A. Itens da tabela "Proibido em qualquer tela"

| # | Problema | Onde | Correção proposta | Componente |
|---|---|---|---|---|
| 1 | Card em volta de conteúdo que não é clicável: Evidências, Comentários, Histórico, Situação e Ações | T5, T6 | Lista aberta com linha fina entre os itens, sem caixa. Situação e Ações ficam na coluna lateral, separadas por linha. Card fica só para objeto clicável | `Lista`, `Secao`, `ItemEvidencia`, `ItemComentario` |
| 2 | Estados vazio e erro dentro de uma caixa com borda. O título de erro é genérico ("Algo deu errado"). A 404 e os erros de T4, T5 e T8 perdem o cabeçalho da página | T2, T3, T4, T5, T8, T10, 404 | Sem caixa: ícone, título, texto e ação alinhados à esquerda, abaixo do cabeçalho da página. O título diz o que falhou: "Não foi possível carregar os projetos". A trilha e o título da página continuam visíveis | `EstadoTela`, `NaoEncontrada` |
| 3 | Até 3 selos empilhados na coluna Status ("Em execução", "1 aguardando aprovação", "1 entrega atrasada") | T3 (os três papéis) | Um selo com o status do projeto. As contagens viram texto secundário embaixo ("1 entrega atrasada" em vermelho, "1 aguardando aprovação") | `PilhaSelos` vira `StatusProjeto` |
| 4 | Um botão primário "Registrar evidência" em cada linha | T3 do Rafael | Botão de contorno nas linhas. Fica um só primário por área | `TabelaEntregas` (ação de linha) |
| 5 | O mesmo atraso escrito duas vezes: "atrasada há 4 dias" sob o prazo e o selo "Atrasada há 4 dias". Na T5, "venceu há 4 dias" ao lado do selo | T4, T5, T6, T7 | Quando há selo de atraso, o prazo mostra só a data. "venceu há" deixa de existir | `DataPrazo`, `TabelaEntregas` |
| 6 | Quatro tabelas, uma para cada organização, com o mesmo cabeçalho repetido | T10 | Uma tabela só, com a organização como linha de grupo | `Tabela` (nova `LinhaGrupo`) |
| 7 | Dois campos de comentário na tela da empresa ("Responder" e "Comentário" em Ações), fáceis de confundir | T5 do Carlos | Em Ações, o rótulo vira "Comentário da decisão", com a ajuda atual. "Responder" continua na conversa | `DecisaoDaEmpresa` |

## B. Larguras estreitas (768 px)

| # | Problema | Onde | Correção proposta | Componente |
|---|---|---|---|---|
| 8 | A linha do tempo corta o marco 4 e a bandeira da prestação de contas, sem nenhum sinal de rolagem | T2, T4, T7 | Abaixo de 1024 px, os marcos ficam empilhados na vertical, sem nada escondido | `RotaDeMarcos` |
| 9 | As tabelas do relatório cortam "Evidências" e escondem "Aprovação da empresa" | T8 | Abaixo de 1024 px, evidências e aprovação descem para dentro da linha da entrega | `Tabela` (variante documento) |
| 10 | A barra superior quebra em duas linhas por causa do cargo longo | T5, T8 (Rafael e Carlos) | Abaixo de 1024 px, mostrar só o nome | `LayoutApp` |
| 11 | "Aprovar entrega" fica no fim da página, depois do histórico | T5 do Carlos | Abaixo de 1024 px, a coluna de Situação e Ações vem antes da descrição | `Entrega.tsx` (só disposição) |
| 12 | "Entrar como Rafael" quebra em duas linhas e fica centralizado, diferente dos outros | T1 | Atalho com o nome à esquerda e o cargo alinhado à direita; se quebrar, quebra alinhado à esquerda | Novo `BotaoAtalho` |

## C. Consistência de texto e de tipografia

| # | Problema | Onde | Correção proposta | Componente |
|---|---|---|---|---|
| 13 | A coluna se chama "Situação" na T2 e "Estado" no resto | T2 | Sempre "Estado". O título do bloco de passos na T5 também diz "Situação" e passa a "Etapas da entrega" | `TabelaEntregas`, `Entrega` |
| 14 | O resumo do assistente diz "TRL 2 para 5" | T9 passo 3 | "TRL 2, meta 5", como no resto do produto | `NovoProjeto` (resumo) |
| 15 | A classe de números força peso 600 e ganha de `font-normal`: tamanhos de arquivo ("2,2 MB") e segundas linhas saem em negrito sem querer | T5, T8, tabelas | Tirar o peso da classe `numeros`. Quem precisa de 600 declara no componente | `index.css` e componentes com números |
| 16 | Componentes usam `text-xs` e `text-xl` do Tailwind, fora da escala | Vários | Dar aos tokens `text-rotulo` e `text-subtitulo` a mesma altura de linha e trocar as classes. Não muda nada na tela | Componentes |
| 17 | Os pontos vazios da escala de TRL quase não aparecem (contraste 1,23:1) | T3, T4 | Ponto vazio em contorno `--line-strong` (pelo menos 3:1) | `EscalaTRL` |
| 18 | "0 de 4 marcos" quebra em duas linhas na coluna Marcos | T3 | "0 de 4" sem quebra; o cabeçalho da coluna já diz "Marcos" | `Projetos` (célula) |

## D. Comportamento e estados

| # | Problema | Onde | Correção proposta | Componente |
|---|---|---|---|---|
| 19 | Escolher um arquivo de 21 MB não mostra erro. A mensagem só aparece depois de clicar em "Enviar" | T6 | Validar ao escolher o arquivo e mostrar logo: "Não foi possível enviar o arquivo. Ele precisa ter até 20 MB." | `RegistrarEvidencia` |
| 20 | Um marco sem entregas aparece como "Em execução" | T4 vazio | Marco sem entregas é "Planejado" | `domain/estados.ts` |
| 21 | Ao abrir o assistente, o título "Modelo do financiador" recebe foco e mostra um contorno azul, como se fosse um campo | T9 | O título continua recebendo foco (é o que o leitor de tela anuncia), mas sem contorno | `GrupoCampos`, `TituloSecao` |
| 22 | No tema escuro, a folha do relatório fica escura e o logo JPG aparece dentro de um retângulo branco | T8 escuro | A folha é a pré-visualização do papel: fica sempre clara | `FolhaDocumento` |

## Regras novas propostas para `docs/design/ai-slop/README.md`

| Não fazer | Fazer no lugar |
|---|---|
| Estado vazio ou de erro dentro de uma caixa com borda | Texto alinhado à esquerda, sem caixa, abaixo do cabeçalho da página |
| Título de erro genérico ("Algo deu errado", "Ops!") | Dizer o que não carregou e o que fazer: "Não foi possível carregar os projetos. Tente de novo." |
| Pilha de selos numa célula | Um selo; as contagens em texto secundário |
| Botão primário repetido em cada linha de tabela ou lista | Ação de linha em contorno ou texto; um primário por área |
| Conteúdo cortado em tela estreita, com rolagem horizontal sem nenhum sinal | Empilhar abaixo de 1024 px; nada escondido |
| Várias tabelas iguais, uma embaixo da outra, repetindo o cabeçalho | Uma tabela com linhas de grupo |
| O mesmo fato em dois formatos lado a lado (selo "Atrasada há 4 dias" e texto "venceu há 4 dias") | Um formato só; o outro lugar mostra só o dado bruto (a data) |

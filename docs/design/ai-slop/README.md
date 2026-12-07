# AI slop: guardrails de interface da Rotta

> Lista do que a IA **não pode** colocar nas telas da Rotta, com o que usar no lugar.
> Leia antes de criar ou alterar qualquer tela. Vale para o protótipo e para o MVP.
> Regra de manutenção: tudo que o Gabriel remover numa curadoria vira uma linha nova aqui, com a data.

## Como usar

1. Antes de construir uma tela, leia este arquivo e `docs/design/componentes.md`.
2. Monte a tela só com componentes de `src/components`. Se faltar um componente, crie o componente primeiro (átomo ou molécula), registre em `componentes.md` e só então use na tela.
3. Depois de pronta, compare a tela com a lista abaixo. Qualquer item encontrado é bug de design, com a mesma prioridade de um bug funcional.

## Proibido em qualquer tela

| Não fazer | Fazer no lugar |
| --- | --- |
| Fileira de cards de indicador iguais (3 ou 4 caixas com número grande e ícone) | Um único destaque por tela; os outros números em linha, com rótulo pequeno e sem caixa |
| Bloco "hero" escuro e gigante com um número enorme no topo de telas internas | Cabeçalho claro e compacto; o número importante em tamanho de título, não de capa |
| Repetir a mesma informação em dois lugares da tela (ex.: prazo da prestação no menu e no conteúdo) | Cada informação mora em um lugar só |
| Card em volta de tudo, card dentro de card | Seções separadas por espaço e por linha fina; card só para objeto clicável |
| Cards com borda colorida na esquerda | Selo de estado com rótulo em texto |
| Padrão decorativo de fundo (chevrons repetidos, grades, manchas, formas soltas) | Chevron só onde ele tem função: linha do tempo de marcos e tela de entrada |
| Ícone dentro de círculo colorido ao lado de cada título | Título sem ícone; ícone só quando ajuda a reconhecer uma ação |
| Seta ou chevron em item de lista que não é clicável | Seta só em item que navega |
| Dois selos para dizer a mesma coisa ("Em execução" + "Atrasada") | Um selo, o mais importante; o outro estado vira texto secundário se for preciso |
| Gradientes, glassmorphism, sombras grandes, brilho | Superfície lisa, borda fina; sombra só em menus flutuantes e modais |
| Emojis, foguete, lâmpada, cérebro, ilustração 3D, mascote | Nada; o conteúdo é a ilustração |
| Texto de marketing ou de boas-vindas dentro do produto ("Bem-vindo de volta!", "Gerencie com facilidade") | Frase que informa o estado real: "Prestação de contas EMBRAPII vence em 61 dias" |
| Dados com cara de falso ("Projeto 1", "Usuário Teste", números redondos) | Dados fictícios realistas da seção 11 do CLAUDE.md |
| Lista de nomes em texto corrido para pessoas ("Participantes: Marina, Rafael...") | Avatares com iniciais e nome no tooltip, ou lista com papel |
| Animações de entrada em tudo, bounce, escala, parallax, contadores que sobem | Transição curta (150 a 200 ms) de opacidade ou cor; respeitar `prefers-reduced-motion` |
| Centralizar conteúdo de trabalho na tela | Alinhamento à esquerda, grade consistente |
| Botão secundário com o mesmo peso visual do primário | Um botão primário por área; os outros em contorno ou texto |
| Estado vazio ou de erro dentro de uma caixa com borda (06/12/2026) | Texto alinhado à esquerda, sem caixa, abaixo do cabeçalho da página |
| Título de erro genérico, como "Algo deu errado" ou "Ops!" (06/12/2026) | Dizer o que não carregou e o que fazer: "Não foi possível carregar os projetos. Tente de novo." |
| Pilha de selos numa célula (06/12/2026) | Um selo; as contagens em texto secundário |
| Botão primário repetido em cada linha de tabela ou lista (06/12/2026) | Ação de linha em contorno ou texto; um primário por área |
| Conteúdo cortado em tela estreita, com rolagem horizontal sem nenhum sinal (06/12/2026) | Empilhar abaixo de 1024 px; nada escondido |
| Várias tabelas iguais, uma embaixo da outra, repetindo o cabeçalho (06/12/2026) | Uma tabela com linhas de grupo |
| O mesmo fato em dois formatos lado a lado, como o selo "Atrasada há 4 dias" e o texto "venceu há 4 dias" (06/12/2026) | Um formato só; o outro lugar mostra só o dado bruto (a data) |
| Tema escuro com o azul-marinho da marca na tela inteira: página, cards e menu na mesma cor (07/12/2026) | Fundo grafite neutro; o azul-marinho fica só no menu |
| Botão primário e item selecionado em azul pastel com texto escuro no tema escuro (07/12/2026) | Preenchimento no azul da marca com texto branco; azul claro só para texto e linha |
| Abrir no tema escuro porque o sistema operacional está no escuro (07/12/2026) | O claro é sempre o padrão; o escuro só por escolha da pessoa |

## Postura de movimento

A Rotta é uma ferramenta séria de gestão. Movimento existe só para dar retorno a uma ação:
- Permitido: fade de 150 a 200 ms ao abrir painel lateral e modal, troca de cor no hover, mudança de estado da entrega (o selo troca com fade), skeleton no carregamento.
- Proibido: animação de entrada da página, elementos que deslizam ao rolar, números que contam, ícones animados.
- Pacotes extras de animação só na etapa final de polimento ("cereja do bolo") e só se o humano aprovar.

## Curadoria de 03/12/2026 (capturas da pasta `docs/design/capturas`)

Itens encontrados nas telas atuais. Corrigir antes da banca:

- [x] **Menu lateral:** padrão de chevrons decorativos no fundo, em todas as telas. Remover. Feito em 06/12: removido de `LayoutApp` e a classe `padrao-chevrons` saiu do CSS.
- [x] **Menu lateral:** bloco "Próxima prestação de contas 61 dias" repete o destaque da Visão geral e aparece até para o Carlos (empresa), que não presta contas ao financiador. Remover do menu, ou mostrar só para a gestora e fora da Visão geral. Feito em 06/12: o bloco saiu do menu (`LayoutApp`). A contagem fica só na Visão geral da gestora.
- [x] **T2 Visão geral:** painel escuro gigante com "61 dias" em tamanho de capa. Reduzir para um cabeçalho de seção claro, com o número em tamanho de título, mantendo a linha de marcos. Feito em 06/12: `FaixaPrestacao` virou cabeçalho de seção claro, com "61 dias" em tamanho de título e a linha de marcos logo abaixo. A frase de atraso repetida saiu (a aba Atrasadas já mostra).
- [x] **T2 Visão geral:** linha de entrega atrasada com dois selos ("Em execução" e "Atrasada há 4 dias"). Mostrar só "Atrasada há 4 dias". Feito em 06/12: `SeloEntrega` mostra um selo só em todas as telas. Atrasada vence o estado, menos em Aguardando aprovação.
- [x] **T2 Visão geral:** itens de "Atividade recente" com chevron na frente, sem serem links. Trocar por avatar com iniciais ou tornar o item clicável para a entrega. Feito em 06/12: o chevron saiu de `ItemAtividade`. Quando o evento é de uma entrega, o texto é link para ela.
- [x] **T4 Workspace:** cabeçalho do projeto em painel escuro ocupando um terço da tela. Trocar por cabeçalho claro e compacto (título, uma linha de metadados, TRL e avatares na mesma faixa), deixando a linha do tempo de marcos como protagonista. Feito em 06/12: `CabecalhoProjeto` claro e compacto. `PainelEscuro` foi removido do kit.
- [x] **T4 Workspace:** "Participantes: Marina, Rafael, Júlia, Carlos" em texto corrido. Trocar por avatares. Feito em 06/12: `GrupoAvatares`, com nome e papel no tooltip e no leitor de tela.
- [x] **T4 Workspace:** "TRL 3 de 6" lê como se a escala fosse até 6. Usar "TRL 3, meta 6" com a escala de 1 a 9. Feito em 06/12: `EscalaTRL` diz "TRL 3, meta 6" (vale também para Projetos).
- [x] **T5 Entrega:** evidência sem ação visível para abrir ou baixar. Mostrar o nome do arquivo como link e um botão "Abrir". Feito em 06/12: em `ItemEvidencia`, o nome do arquivo é link e há o botão "Abrir".

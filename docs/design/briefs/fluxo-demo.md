# Brief · fluxo da demo (#12, T1, T4, T5, T6, T7)

Resultado do `/impeccable shape` em modo compacto. As telas já estão especificadas no `CLAUDE.md` (seção 4) e o layout A foi escolhido em 01/12/2026. A confirmação foi dada pela ordem "siga nessa ordem". As suposições abaixo estão marcadas e podem ser corrigidas.

**Modo:** Operate. Quem usa completa uma tarefa; a marca aparece nos detalhes. Densidade média a alta, movimento mínimo.

## Modo demonstração (#12)
- Seletor no topo, com rótulo "Modo demonstração", borda tracejada e papel + nome de cada persona.
- Trocar de papel mantém a página atual quando o novo papel pode vê-la; senão vai para a página inicial dele.
- Teclado: abre com Enter ou espaço, setas escolhem.

## T1 · Entrar
- Painel azul-principal à esquerda com o logo negativo, a tagline e um conjunto de chevrons (um só laranja). Formulário à direita.
- E-mail e senha com validação; atalhos "Entrar como Marina / Rafael / Carlos" abaixo, em lista.
- Estados: enviando e erro ("E-mail ou senha incorretos. Confira os dados e tente de novo."). Não lista dados, então não há estado vazio.
- Suposição: o e-mail e a senha funcionam de verdade na API simulada (`marina@instituto.exemplo`, senha `rotta2026`).

## T4 · Workspace do projeto
- Cabeçalho: nome, financiador, período, TRL atual e meta, participantes.
- Abas (Radix): Marcos, Entregas, Participantes, Histórico. A aba fica em `?aba=`.
- Marcos: quatro chevrons de mesma largura (layout A), cada um com prazo, título, entregas aprovadas e barra de progresso. O marco selecionado fica em `?marco=`. Abaixo, a tabela de entregas do marco.
- Marco inicial: o que tem entrega atrasada; se não houver, o primeiro em execução.
- Entregas: quadro com uma coluna por estado gravado. Atrasada aparece como segundo selo no cartão.
- Estados: carregando, vazio ("Este projeto ainda não tem entregas. Cadastre as entregas do plano de trabalho."), erro.

## T7 · Visão da empresa
- A mesma T4, com um bloco "Aguardando sua aprovação" acima das abas, listando as entregas que dependem da empresa, cada uma com o botão "Abrir entrega".
- Suposição de "filtrada pelo que a empresa pode ver": a empresa vê só os projetos dela e não vê ações de registrar evidência nem o relatório do período. O resto é igual.

## T5 · Entrega
- Cabeçalho com título, selos de estado, responsável, prazo relativo e marco.
- Coluna principal: descrição, evidências (arquivo, descrição, quem enviou e quando), comentários e histórico. Coluna lateral: ações do papel.
- Pesquisador, com a entrega em execução, planejada ou devolvida: "Registrar evidência".
- Empresa, com a entrega aguardando aprovação: "Aprovar entrega" e "Devolver com comentário". Devolver exige comentário.
- Retorno visível na hora: o selo muda, aparece um aviso do que aconteceu ("Entrega aprovada. O marco 1 tem 2 de 2 entregas aprovadas") e o histórico ganha a linha nova.

## T6 · Registrar evidência
- Painel lateral (Radix Dialog) aberto a partir da T5. Campo de arrastar arquivo ou clicar, descrição curta (até 280 caracteres) e "Enviar para aprovação".
- Meta: menos de 1 minuto. Foco inicial no campo de arquivo; Esc fecha.
- Estados: vazio ("Nenhuma evidência ainda. Arraste um arquivo ou clique para enviar."), enviando (envio simulado) e erro de tamanho ("Não foi possível enviar o arquivo. Ele precisa ter até 20 MB.").

## Fora do escopo desta rodada
Notificações reais, edição de entrega, exclusão de evidência, abrir o arquivo anexado (o upload é simulado).

# ADR: regra do período do relatório (provisória)

- **Data:** 15/12/2026
- **Estado:** aceita, **provisória**
- **Decisão de:** humano (issue #41), com a recomendação da equipe técnica
- **Vale para:** o MVP e a banca de 22/12/2026. A regra é revista depois da validação com os financiadores.

## Contexto

O relatório do período (T8) é o que vai para o financiador na prestação de contas. Ele precisa de duas regras: qual é o período e quais entregas entram nele. O protótipo usava uma suposição. Ainda não houve conversa de validação que confirme como a EMBRAPII e a ANP definem o que entra em cada prestação.

A #62 (relatório montado no servidor) dependia dessa decisão.

## Decisão

Manter a regra do protótipo, agora no servidor:

- **Período:** termina na data da próxima prestação de contas do projeto e começa seis meses antes, sem passar do início do projeto. Quando o mês de início é mais curto, o dia cai no último dia dele (31/08 menos seis meses é 28/02).
- **Entra no período** a entrega que vence até o fim do período **ou** que já tem evidência registrada.
- O que não entra aparece à parte, em "Próximos períodos", e não conta como pendência.

A regra fica em `PeriodoRelatorio` e `Entrega.EntraNoPeriodo` (domínio), com testes em `PeriodoRelatorioTests` e `EntregaTests`. O endpoint é `GET /api/projetos/{id}/relatorio`.

## Por que provisória

É uma **hipótese**, não um fato confirmado. Não está documentado se:

- a prestação é mesmo semestral para os dois financiadores;
- entrega adiantada (com evidência antes do prazo) entra no período em que foi feita ou no período do prazo;
- o período começa na prestação anterior ou numa data fixa do contrato.

A issue #41 fica aberta até a validação. A interface não apresenta a regra como norma do financiador.

## Consequências

- Mudar a regra depois é trocar `PeriodoRelatorio.De` e `EntraNoPeriodo` e ajustar os testes; o contrato da API não muda.
- O mock (`src/domain/estados.ts`) repete a regra para o plano B. Se a regra mudar, os dois mudam juntos.

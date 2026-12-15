namespace Rotta.Domain.Projetos;

/// <summary>
/// Período da prestação de contas: termina na data da próxima prestação e começa no máximo seis meses
/// antes, nunca antes do início do projeto. Quais entregas entram é <see cref="Entrega.EntraNoPeriodo"/>.
/// Regra provisória registrada em docs/adr/2026-12-15-regra-do-periodo.md (#41).
/// </summary>
public readonly record struct PeriodoRelatorio(DateOnly Inicio, DateOnly Fim)
{
    public static PeriodoRelatorio De(Projeto projeto)
    {
        var fim = projeto.ProximaPrestacaoContas;
        var seisMeses = fim.AddMonths(-6); // 31/08 menos seis meses é 28/02: o dia fica no último do mês
        return new PeriodoRelatorio(seisMeses > projeto.Inicio ? seisMeses : projeto.Inicio, fim);
    }

    public bool Inclui(Entrega entrega) => entrega.EntraNoPeriodo(Fim);
}

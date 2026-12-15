using Rotta.Domain.Comum;
using Rotta.Domain.Projetos;

namespace Rotta.Domain.Tests;

/// <summary>Período do relatório (#41, regra provisória): seis meses até a prestação, sem passar do início.</summary>
public class PeriodoRelatorioTests
{
    private static Projeto ProjetoCom(DateOnly inicio, DateOnly prestacao) =>
        new("p", "ict", "emp", "Nome", Financiador.EMBRAPII, StatusProjeto.EmExecucao,
            inicio, new DateOnly(2028, 12, 31), 3, 6, prestacao);

    [Fact]
    public void Periodo_vai_de_seis_meses_antes_ate_a_prestacao()
    {
        var periodo = PeriodoRelatorio.De(ProjetoCom(new DateOnly(2025, 1, 1), new DateOnly(2027, 1, 15)));

        Assert.Equal(new DateOnly(2026, 7, 15), periodo.Inicio);
        Assert.Equal(new DateOnly(2027, 1, 15), periodo.Fim);
    }

    [Fact]
    public void Periodo_nao_comeca_antes_do_projeto()
    {
        var periodo = PeriodoRelatorio.De(ProjetoCom(new DateOnly(2026, 10, 1), new DateOnly(2027, 1, 15)));

        Assert.Equal(new DateOnly(2026, 10, 1), periodo.Inicio);
    }

    [Fact]
    public void Fim_de_mes_maior_cai_no_ultimo_dia_do_mes_menor()
    {
        var periodo = PeriodoRelatorio.De(ProjetoCom(new DateOnly(2025, 1, 1), new DateOnly(2027, 8, 31)));

        Assert.Equal(new DateOnly(2027, 2, 28), periodo.Inicio);
    }
}

using Rotta.Domain.Comum;
using Rotta.Domain.Projetos;
using E = Rotta.Domain.Comum.EstadoEntrega;

namespace Rotta.Domain.Tests;

public class MarcoTests
{
    [Fact]
    public void Sem_entregas_e_planejado() => Assert.Equal(EstadoMarco.Planejado, Marco.EstadoDe([]));

    [Fact]
    public void Todas_aprovadas_e_concluido() => Assert.Equal(EstadoMarco.Concluido, Marco.EstadoDe([E.Aprovada, E.Aprovada]));

    [Fact]
    public void Todas_planejadas_e_planejado() => Assert.Equal(EstadoMarco.Planejado, Marco.EstadoDe([E.Planejada, E.Planejada]));

    [Theory]
    [InlineData(E.Aprovada, E.Planejada)]
    [InlineData(E.Aprovada, E.AguardandoAprovacao)]
    [InlineData(E.Devolvida, E.EmExecucao)]
    [InlineData(E.Planejada, E.EmExecucao)]
    public void Misturado_e_em_execucao(E a, E b) => Assert.Equal(EstadoMarco.EmExecucao, Marco.EstadoDe([a, b]));
}

using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Rotta.Application.Abstracoes;
using Rotta.Infrastructure;

namespace Rotta.Api.Tests;

public class RelogioTests
{
    private static IRelogio Montar(Dictionary<string, string?> valores)
    {
        var configuracao = new ConfigurationBuilder().AddInMemoryCollection(valores).Build();
        return new ServiceCollection()
            .AddInfraestrutura(configuracao)
            .BuildServiceProvider()
            .GetRequiredService<IRelogio>();
    }

    [Fact]
    public void Sem_data_de_referencia_hoje_e_a_data_real()
    {
        var relogio = Montar([]);

        Assert.Equal(DateOnly.FromDateTime(DateTime.UtcNow), relogio.Hoje);
    }

    [Fact]
    public void Com_data_de_referencia_hoje_fica_fixo_e_o_momento_continua_real()
    {
        var relogio = Montar(new() { ["Relogio:DataReferencia"] = "2027-01-15" });

        Assert.Equal(new DateOnly(2027, 1, 15), relogio.Hoje);
        Assert.True((DateTimeOffset.UtcNow - relogio.Agora).Duration() < TimeSpan.FromMinutes(1));
    }
}

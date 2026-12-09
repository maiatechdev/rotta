using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Rotta.Infrastructure.Dados.Seed;

namespace Rotta.Infrastructure.Dados;

/// <summary>
/// Aplica as migrations e o seed de demonstração na inicialização, só onde é permitido.
/// </summary>
public static class PreparacaoBanco
{
    /// <summary>Nome do ambiente da banca, além de Development.</summary>
    public const string AmbienteDemonstracao = "Demonstracao";

    /// <summary>
    /// O seed só roda em desenvolvimento e demonstração, e só se <c>Banco:SeedDemonstracao</c> for true.
    /// Em produção ele nunca roda, mesmo com a chave ligada.
    /// </summary>
    public static bool SeedPermitido(IHostEnvironment ambiente, IConfiguration configuracao) =>
        (ambiente.IsDevelopment() || ambiente.IsEnvironment(AmbienteDemonstracao))
        && string.Equals(configuracao["Banco:SeedDemonstracao"], "true", StringComparison.OrdinalIgnoreCase);

    public static async Task PrepararAsync(IServiceProvider servicos, CancellationToken ct = default)
    {
        var ambiente = servicos.GetRequiredService<IHostEnvironment>();
        var configuracao = servicos.GetRequiredService<IConfiguration>();
        if (!SeedPermitido(ambiente, configuracao)) return;

        await using var escopo = servicos.CreateAsyncScope();
        var db = escopo.ServiceProvider.GetRequiredService<RottaDbContext>();
        var log = escopo.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(PreparacaoBanco));

        await db.Database.MigrateAsync(ct);
        if (await SeedDemonstracao.AplicarAsync(db, ct))
            log.LogInformation("Seed de demonstração aplicado no ambiente {Ambiente}.", ambiente.EnvironmentName);
    }
}

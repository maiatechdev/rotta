using System.Globalization;
using Microsoft.Extensions.Configuration;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Rotta.Application.Abstracoes;
using Rotta.Infrastructure.Dados;
using Rotta.Infrastructure.Relogio;

namespace Rotta.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Registra os serviços de infraestrutura.
    /// <c>ConnectionStrings:Rotta</c> aponta para o PostgreSQL.
    /// <c>Relogio:DataReferencia</c> (AAAA-MM-DD) liga o relógio fixo do ambiente de demonstração.
    /// </summary>
    public static IServiceCollection AddInfraestrutura(this IServiceCollection services, IConfiguration configuracao)
    {
        services.AddSingleton(TimeProvider.System);

        // ConnectionStrings:Rotta vem de user secrets (local) ou de variável de ambiente (hospedado).
        services.AddDbContext<RottaDbContext>(opcoes => opcoes
            .UseNpgsql(configuracao.GetConnectionString("Rotta"),
                npgsql => npgsql.MigrationsHistoryTable("__ef_migracoes"))
            .UseSnakeCaseNamingConvention());

        var dataReferencia = configuracao["Relogio:DataReferencia"];
        if (string.IsNullOrWhiteSpace(dataReferencia))
        {
            services.AddSingleton<IRelogio, RelogioSistema>();
        }
        else
        {
            var data = DateOnly.ParseExact(dataReferencia, "yyyy-MM-dd", CultureInfo.InvariantCulture);
            services.AddSingleton<IRelogio>(sp => new RelogioReferencia(sp.GetRequiredService<TimeProvider>(), data));
        }

        return services;
    }
}

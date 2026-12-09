using System.Globalization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Rotta.Application.Abstracoes;
using Rotta.Infrastructure.Relogio;

namespace Rotta.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Registra os serviços de infraestrutura.
    /// <c>Relogio:DataReferencia</c> (AAAA-MM-DD) liga o relógio fixo do ambiente de demonstração.
    /// </summary>
    public static IServiceCollection AddInfraestrutura(this IServiceCollection services, IConfiguration configuracao)
    {
        services.AddSingleton(TimeProvider.System);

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

using System.Globalization;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Rotta.Application.Abstracoes;
using Rotta.Application.Leitura;
using Rotta.Application.Sessao;
using Rotta.Infrastructure.Consultas;
using Rotta.Infrastructure.Identidade;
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

        // Sem HTTP (seed, testes de banco), ninguém está logado e nenhum projeto é visível.
        // A API troca pelo contexto lido do cookie de sessão.
        services.TryAddScoped<IContextoUsuario, ContextoSemUsuario>();

        // ConnectionStrings:Rotta vem de user secrets (local) ou de variável de ambiente (hospedado).
        services.AddDbContext<RottaDbContext>(opcoes => opcoes
            .UseNpgsql(configuracao.GetConnectionString("Rotta"),
                npgsql => npgsql.MigrationsHistoryTable("__ef_migracoes"))
            .UseSnakeCaseNamingConvention());

        // Contas do ASP.NET Core Identity. O cookie de sessão é configurado em Rotta.Api.
        services
            .AddIdentityCore<ContaUsuario>(opcoes =>
            {
                opcoes.User.RequireUniqueEmail = true;
                // Comprimento acima de complexidade (recomendação do NIST SP 800-63B).
                opcoes.Password.RequiredLength = 8;
                opcoes.Password.RequireDigit = false;
                opcoes.Password.RequireLowercase = false;
                opcoes.Password.RequireUppercase = false;
                opcoes.Password.RequireNonAlphanumeric = false;
            })
            .AddEntityFrameworkStores<RottaDbContext>()
            .AddSignInManager();
        services.AddScoped<IServicoSessao, ServicoSessao>();
        services.AddScoped<IConsultas, Consultas.Consultas>();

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

using System.Globalization;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Rotta.Application.Abstracoes;
using Rotta.Application.Entregas;
using Rotta.Application.Evidencias;
using Rotta.Application.Leitura;
using Rotta.Infrastructure.Armazenamento;
using Rotta.Infrastructure.Entregas;
using Rotta.Application.Convites;
using Rotta.Application.Gestao;
using Rotta.Infrastructure.Gestao;
using Rotta.Infrastructure.Evidencias;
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
            .UseNpgsql(StringDeConexao(configuracao.GetConnectionString("Rotta")),
                npgsql => npgsql.MigrationsHistoryTable("__ef_migracoes"))
            .UseSnakeCaseNamingConvention());

        // Chaves que cifram o cookie de sessão e o token antiforgery, guardadas no PostgreSQL. Na Render
        // o disco do contêiner some a cada reinício; com as chaves lá, todo mundo voltaria para Entrar (#90).
        // O nome fixo faz as chaves valerem entre versões publicadas da API.
        services.AddDataProtection()
            .SetApplicationName("rotta")
            .PersistKeysToDbContext<RottaDbContext>();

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
        services.AddScoped<IServicoEvidencias, ServicoEvidencias>();
        services.AddScoped<IServicoEntregas, ServicoEntregas>();
        services.AddScoped<IServicoGestao, ServicoGestao>();
        services.AddScoped<IServicoConvites, ServicoConvites>();
        AddArmazenamento(services, configuracao);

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

    /// <summary>
    /// Sem Kerberos: o Npgsql tenta criptografia GSS antes do TLS por padrão, o que custa uma ida e
    /// volta a mais em cada conexão nova (e uma biblioteca que a imagem Docker não tem). O Supabase
    /// usa TLS (<c>SSL Mode=Require</c> na string de conexão). Quem definir o modo na string vence.
    /// </summary>
    internal static string? StringDeConexao(string? original)
    {
        if (string.IsNullOrWhiteSpace(original)) return original;
        var construtor = new Npgsql.NpgsqlConnectionStringBuilder(original);
        if (!original.Contains("GSS Encryption Mode", StringComparison.OrdinalIgnoreCase)
            && !original.Contains("GssEncryptionMode", StringComparison.OrdinalIgnoreCase))
            construtor.GssEncryptionMode = Npgsql.GssEncryptionMode.Disable;
        return construtor.ConnectionString;
    }

    /// <summary>
    /// <c>Armazenamento:Provedor</c>: "Disco" (padrão, pasta <c>Armazenamento:Pasta</c>) ou "Supabase"
    /// (<c>Supabase:Url</c>, <c>Supabase:ChaveSecreta</c> e <c>Supabase:Bucket</c>, padrão "evidencias").
    /// A chave secreta vem de variável de ambiente, nunca do repositório.
    /// </summary>
    private static void AddArmazenamento(IServiceCollection services, IConfiguration configuracao)
    {
        if (string.Equals(configuracao["Armazenamento:Provedor"], "Supabase", StringComparison.OrdinalIgnoreCase))
        {
            var url = configuracao["Supabase:Url"] ?? throw new InvalidOperationException("Defina Supabase:Url.");
            var chave = configuracao["Supabase:ChaveSecreta"] ?? throw new InvalidOperationException("Defina Supabase:ChaveSecreta.");
            var bucket = configuracao["Supabase:Bucket"] ?? "evidencias";
            services.AddHttpClient("supabase-storage", http =>
            {
                http.BaseAddress = new Uri(url.TrimEnd('/') + "/");
                http.DefaultRequestHeaders.Add("apikey", chave);
                http.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", chave);
                http.Timeout = TimeSpan.FromSeconds(60);
            });
            services.AddScoped<IArmazenamentoArquivos>(sp =>
                new ArmazenamentoSupabase(sp.GetRequiredService<IHttpClientFactory>().CreateClient("supabase-storage"), bucket));
            return;
        }

        var pasta = configuracao["Armazenamento:Pasta"];
        if (string.IsNullOrWhiteSpace(pasta)) pasta = Path.Combine(AppContext.BaseDirectory, "armazenamento");
        services.AddSingleton<IArmazenamentoArquivos>(new ArmazenamentoDisco(Path.GetFullPath(pasta)));
    }
}

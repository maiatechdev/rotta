using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Domain.Comum;
using Rotta.Infrastructure.Dados;
using Rotta.Infrastructure.Relogio;
using Testcontainers.PostgreSql;

namespace Rotta.Api.Tests.Infra;

/// <summary>API sem banco: para os testes que não tocam em dados.</summary>
public class FabricaSemBanco : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder) =>
        builder.UseSetting("Banco:SeedDemonstracao", "false");
}

/// <summary>
/// API com PostgreSQL real num contêiner (mesma versão principal do Supabase), com as
/// migrations e o seed de demonstração aplicados na inicialização.
/// </summary>
public class FabricaComBanco : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public string ConnectionString => _postgres.GetConnectionString();

    public async Task InitializeAsync()
    {
        await _postgres.StartAsync();
        _ = Server; // sobe a API: migrations e seed rodam aqui
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:Rotta", _postgres.GetConnectionString());
        builder.UseSetting("Banco:SeedDemonstracao", "true");
        builder.UseSetting("Banco:SenhaDemonstracao", SenhaDemo);
        builder.UseSetting("Armazenamento:Pasta", PastaArmazenamento);
        builder.UseSetting("Login:TentativasPorMinuto", TentativasPorMinuto.ToString(System.Globalization.CultureInfo.InvariantCulture));
    }

    public const string SenhaDemo = "rotta2026";

    /// <summary>Pasta temporária, só desta fábrica, para os arquivos de evidência.</summary>
    public string PastaArmazenamento { get; } = Path.Combine(Path.GetTempPath(), "rotta-testes", Guid.NewGuid().ToString("N"));

    /// <summary>Contexto do banco "como" uma pessoa, com os filtros e a auditoria reais.</summary>
    public RottaDbContext Contexto(IContextoUsuario contexto) =>
        new(new DbContextOptionsBuilder<RottaDbContext>()
                .UseNpgsql(ConnectionString)
                .UseSnakeCaseNamingConvention()
                .Options,
            contexto,
            new RelogioSistema(TimeProvider.System));

    /// <summary>Alto por padrão, para os testes de login não esbarrarem no limite.</summary>
    protected virtual int TentativasPorMinuto => 1000;

    /// <summary>Cliente em HTTPS (o cookie de sessão é Secure), guardando os cookies entre chamadas.</summary>
    public ClienteRotta NovoCliente() =>
        new(CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), HandleCookies = true }));

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
        if (Directory.Exists(PastaArmazenamento)) Directory.Delete(PastaArmazenamento, recursive: true);
    }
}

/// <summary>Mesma API com o limite de login baixo, para provar o 429.</summary>
public class FabricaComLimiteBaixo : FabricaComBanco
{
    public const int Limite = 3;
    protected override int TentativasPorMinuto => Limite;
}

/// <summary>Contexto de usuário fixo, para os testes que falam direto com o banco.</summary>
public sealed record Como(string? UsuarioId, string? OrganizacaoId, Papel? Papel) : IContextoUsuario;

/// <summary>
/// A API como no ambiente publicado: ambiente Demonstracao, atrás de dois proxies (Vercel e Render)
/// que encerram o HTTPS, e com o limite de login baixo.
/// </summary>
public class FabricaAtrasDeProxy : FabricaComLimiteBaixo
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseEnvironment(PreparacaoBanco.AmbienteDemonstracao);
        builder.UseSetting("Proxy:Saltos", "2");
    }
}

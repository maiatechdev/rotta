using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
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
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
    }
}

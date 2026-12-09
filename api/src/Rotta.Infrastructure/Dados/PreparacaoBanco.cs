using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Rotta.Infrastructure.Dados.Seed;
using Rotta.Infrastructure.Identidade;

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

        var senha = configuracao["Banco:SenhaDemonstracao"];
        if (string.IsNullOrWhiteSpace(senha))
        {
            log.LogWarning("Banco:SenhaDemonstracao não definida: as contas da demonstração não foram criadas.");
            return;
        }
        var contas = escopo.ServiceProvider.GetRequiredService<UserManager<ContaUsuario>>();
        var criadas = await CriarContasAsync(db, contas, senha, ct);
        if (criadas > 0) log.LogInformation("{Total} contas da demonstração criadas.", criadas);
    }

    /// <summary>
    /// Cria a conta (com a senha da demonstração) de cada usuário do seed que ainda não tem uma.
    /// A senha passa pelo hash do Identity; nunca fica gravada em texto.
    /// </summary>
    public static async Task<int> CriarContasAsync(RottaDbContext db, UserManager<ContaUsuario> contas, string senha, CancellationToken ct = default)
    {
        var comConta = await db.Users.Select(c => c.Id).ToListAsync(ct);
        var semConta = await db.Usuarios.Where(u => !comConta.Contains(u.Id)).ToListAsync(ct);

        foreach (var usuario in semConta)
        {
            var conta = new ContaUsuario { Id = usuario.Id, UserName = usuario.Email, Email = usuario.Email, EmailConfirmed = true };
            var resultado = await contas.CreateAsync(conta, senha);
            if (!resultado.Succeeded)
                throw new InvalidOperationException(
                    $"Não foi possível criar a conta de {usuario.Id}: {string.Join(" ", resultado.Errors.Select(e => e.Code))}");
        }
        return semConta.Count;
    }
}

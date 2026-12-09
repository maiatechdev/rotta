using System.Reflection;

namespace Rotta.Domain.Tests;

/// <summary>
/// O domínio não depende de framework (CLAUDE.md, seção 4): nada de EF Core, ASP.NET
/// nem das outras camadas da Rotta.
/// </summary>
public class ArquiteturaTests
{
    [Fact]
    public void Dominio_so_referencia_a_biblioteca_padrao()
    {
        var dominio = Assembly.Load("Rotta.Domain");

        var proibidas = dominio.GetReferencedAssemblies()
            .Select(a => a.Name ?? "")
            .Where(nome => nome.StartsWith("Microsoft.EntityFrameworkCore")
                        || nome.StartsWith("Microsoft.AspNetCore")
                        || nome.StartsWith("Npgsql")
                        || (nome.StartsWith("Rotta.") && nome != "Rotta.Domain"))
            .ToList();

        Assert.Empty(proibidas);
    }
}

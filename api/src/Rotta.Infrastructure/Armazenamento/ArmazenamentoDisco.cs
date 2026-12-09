using System.Text.RegularExpressions;
using Rotta.Application.Abstracoes;

namespace Rotta.Infrastructure.Armazenamento;

/// <summary>
/// Disco local, para desenvolvimento e testes. A pasta (<c>Armazenamento:Pasta</c>) fica fora
/// de wwwroot e do Git; o arquivo só sai pelo endpoint autorizado.
/// </summary>
public sealed partial class ArmazenamentoDisco(string pasta) : IArmazenamentoArquivos
{
    public async Task GravarAsync(string chave, Stream conteudo, string tipoConteudo, CancellationToken ct)
    {
        Directory.CreateDirectory(pasta);
        await using var destino = new FileStream(Caminho(chave), FileMode.CreateNew, FileAccess.Write, FileShare.None);
        await conteudo.CopyToAsync(destino, ct);
    }

    public Task<Stream?> AbrirAsync(string chave, CancellationToken ct)
    {
        var caminho = Caminho(chave);
        return Task.FromResult<Stream?>(File.Exists(caminho)
            ? new FileStream(caminho, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true)
            : null);
    }

    public Task ApagarAsync(string chave, CancellationToken ct)
    {
        File.Delete(Caminho(chave));
        return Task.CompletedTask;
    }

    /// <summary>A chave é gerada pelo servidor; mesmo assim, só aceita hexadecimal (nada de "../").</summary>
    private string Caminho(string chave) =>
        ChaveValida().IsMatch(chave)
            ? Path.Combine(pasta, chave)
            : throw new ArgumentException("Chave de armazenamento inválida.", nameof(chave));

    [GeneratedRegex("^[a-f0-9]{32}$")]
    private static partial Regex ChaveValida();
}

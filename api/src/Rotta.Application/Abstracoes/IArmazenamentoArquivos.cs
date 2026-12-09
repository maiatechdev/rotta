namespace Rotta.Application.Abstracoes;

/// <summary>
/// Armazenamento privado dos arquivos de evidência (CLAUDE.md, seção 8). Disco local no
/// desenvolvimento; bucket privado do Supabase no ambiente publicado. A chave é sempre gerada
/// pelo servidor; o nome original do arquivo fica só no banco. Nenhuma URL pública.
/// </summary>
public interface IArmazenamentoArquivos
{
    Task GravarAsync(string chave, Stream conteudo, string tipoConteudo, CancellationToken ct);

    /// <summary>O conteúdo do arquivo, ou nulo se a chave não existe.</summary>
    Task<Stream?> AbrirAsync(string chave, CancellationToken ct);

    Task ApagarAsync(string chave, CancellationToken ct);
}

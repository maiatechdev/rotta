namespace Rotta.Domain.Projetos;

/// <summary>
/// Arquivo e descrição que provam a entrega. O arquivo fica em armazenamento privado, com
/// nome gerado pelo servidor (<see cref="ChaveArmazenamento"/>); o nome original fica só aqui.
/// </summary>
public class Evidencia
{
    public string Id { get; private set; } = default!;
    public string EntregaId { get; private set; } = default!;
    public string NomeArquivo { get; private set; } = default!;
    public string TipoConteudo { get; private set; } = default!;
    public long TamanhoBytes { get; private set; }
    /// <summary>Nulo só nas evidências do seed, que não têm arquivo de verdade.</summary>
    public string? ChaveArmazenamento { get; private set; }
    public string Descricao { get; private set; } = default!;
    public string EnviadaPorId { get; private set; } = default!;
    public DateTimeOffset EnviadaEm { get; private set; }

    private Evidencia() { }

    public Evidencia(
        string id, string entregaId, string nomeArquivo, string tipoConteudo, long tamanhoBytes,
        string? chaveArmazenamento, string descricao, string enviadaPorId, DateTimeOffset enviadaEm)
    {
        Id = id;
        EntregaId = entregaId;
        NomeArquivo = nomeArquivo;
        TipoConteudo = tipoConteudo;
        TamanhoBytes = tamanhoBytes;
        ChaveArmazenamento = chaveArmazenamento;
        Descricao = descricao;
        EnviadaPorId = enviadaPorId;
        EnviadaEm = enviadaEm;
    }
}

using Rotta.Application.Leitura;

namespace Rotta.Application.Evidencias;

public sealed record ArquivoParaEnvio(string NomeOriginal, long Tamanho, Stream Conteudo);

public sealed record ArquivoParaDownload(Stream Conteudo, string NomeArquivo, string TipoConteudo);

public enum FalhaEnvio { Nenhuma, NaoEncontrada, ArquivoGrande, TipoNaoAceito, DescricaoInvalida }

/// <summary>Envio e download de evidências (#57). A visibilidade vem dos filtros do banco.</summary>
public interface IServicoEvidencias
{
    public const long TamanhoMaximo = 20L * 1024 * 1024;

    /// <summary>
    /// Só o pesquisador do projeto, com a entrega em Planejada, Em execução ou Devolvida.
    /// Papel errado: SemPermissaoException (403). Estado errado: RegraVioladaException (409).
    /// </summary>
    Task<(FalhaEnvio Falha, EntregaDto? Entrega)> RegistrarAsync(string entregaId, ArquivoParaEnvio arquivo, string? descricao, CancellationToken ct);

    /// <summary>Nulo quando a evidência não existe ou a pessoa não enxerga o projeto (404).</summary>
    Task<ArquivoParaDownload?> AbrirArquivoAsync(string evidenciaId, CancellationToken ct);
}

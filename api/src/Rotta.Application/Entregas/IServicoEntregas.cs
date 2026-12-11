using Rotta.Application.Leitura;

namespace Rotta.Application.Entregas;

/// <summary>
/// Decisão da empresa e comentários numa entrega (#58). A visibilidade vem dos filtros do banco:
/// nulo quer dizer que a entrega não existe ou a pessoa não enxerga o projeto (404).
/// </summary>
public interface IServicoEntregas
{
    public const int TextoMaximo = 4000;

    /// <summary>
    /// Só o representante da empresa do projeto, com a entrega em Aguardando aprovação.
    /// Papel errado: SemPermissaoException (403). Estado errado: RegraVioladaException (409).
    /// Decisão fora da lista ou devolução sem motivo: DadoInvalidoException (422).
    /// </summary>
    Task<EntregaDto?> DecidirAsync(string entregaId, string? decisao, string? comentario, CancellationToken ct);

    /// <summary>Quem enxerga o projeto. Texto vazio: DadoInvalidoException (422).</summary>
    Task<EntregaDto?> ComentarAsync(string entregaId, string? texto, CancellationToken ct);
}

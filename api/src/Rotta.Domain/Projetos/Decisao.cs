using Rotta.Domain.Comum;

namespace Rotta.Domain.Projetos;

/// <summary>Aprovação ou devolução da empresa. Devolução exige motivo.</summary>
public class Decisao
{
    public string Id { get; private set; } = default!;
    public string EntregaId { get; private set; } = default!;
    public TipoDecisao Tipo { get; private set; }
    public string PorId { get; private set; } = default!;
    public string? Motivo { get; private set; }
    public DateTimeOffset Em { get; private set; }

    private Decisao() { }

    internal Decisao(string id, string entregaId, TipoDecisao tipo, string porId, string? motivo, DateTimeOffset em)
    {
        Id = id;
        EntregaId = entregaId;
        Tipo = tipo;
        PorId = porId;
        Motivo = motivo;
        Em = em;
    }
}

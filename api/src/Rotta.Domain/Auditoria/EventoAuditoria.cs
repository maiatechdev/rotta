namespace Rotta.Domain.Auditoria;

/// <summary>
/// Quem fez o quê, quando, em qual projeto. Só inserção: alimenta o Histórico e o relatório.
/// </summary>
public class EventoAuditoria
{
    public string Id { get; private set; } = default!;
    /// <summary>Instituto (tenant) do evento.</summary>
    public string InstitutoId { get; private set; } = default!;
    public string? ProjetoId { get; private set; }
    public string? EntregaId { get; private set; }
    public string AtorId { get; private set; } = default!;
    /// <summary>Tipo estável do evento, por exemplo <c>evidencia.enviada</c> ou <c>entrega.aprovada</c>.</summary>
    public string Tipo { get; private set; } = default!;
    /// <summary>Frase pronta para o Histórico, por exemplo: Carlos aprovou "Carcaça protótipo".</summary>
    public string Texto { get; private set; } = default!;
    public DateTimeOffset Em { get; private set; }

    private EventoAuditoria() { }

    public EventoAuditoria(string id, string institutoId, string? projetoId, string? entregaId, string atorId, string tipo, string texto, DateTimeOffset em)
    {
        Id = id;
        InstitutoId = institutoId;
        ProjetoId = projetoId;
        EntregaId = entregaId;
        AtorId = atorId;
        Tipo = tipo;
        Texto = texto;
        Em = em;
    }
}

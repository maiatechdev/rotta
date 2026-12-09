namespace Rotta.Domain.Projetos;

/// <summary>Conversa na entrega.</summary>
public class Comentario
{
    public string Id { get; private set; } = default!;
    public string EntregaId { get; private set; } = default!;
    public string AutorId { get; private set; } = default!;
    public string Texto { get; private set; } = default!;
    public DateTimeOffset CriadoEm { get; private set; }

    private Comentario() { }

    internal Comentario(string id, string entregaId, string autorId, string texto, DateTimeOffset criadoEm)
    {
        Id = id;
        EntregaId = entregaId;
        AutorId = autorId;
        Texto = texto;
        CriadoEm = criadoEm;
    }
}

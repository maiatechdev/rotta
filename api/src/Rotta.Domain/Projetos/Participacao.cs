namespace Rotta.Domain.Projetos;

/// <summary>Pessoa que participa de um projeto. Define quem enxerga o projeto, além da gestão.</summary>
public class Participacao
{
    public string ProjetoId { get; private set; } = default!;
    public string UsuarioId { get; private set; } = default!;

    private Participacao() { }

    internal Participacao(string projetoId, string usuarioId)
    {
        ProjetoId = projetoId;
        UsuarioId = usuarioId;
    }
}

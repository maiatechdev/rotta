using Rotta.Domain.Comum;

namespace Rotta.Domain.Projetos;

/// <summary>Ponto de controle com prazo e ordem. O estado é derivado das entregas.</summary>
public class Marco
{
    public string Id { get; private set; } = default!;
    public string ProjetoId { get; private set; } = default!;
    public int Ordem { get; private set; }
    public string Titulo { get; private set; } = default!;
    public DateOnly Prazo { get; private set; }

    private Marco() { }

    internal Marco(string id, string projetoId, int ordem, string titulo, DateOnly prazo)
    {
        Id = id;
        ProjetoId = projetoId;
        Ordem = ordem;
        Titulo = titulo;
        Prazo = prazo;
    }

    /// <summary>
    /// Concluído se todas as entregas estão aprovadas e existe pelo menos uma; Planejado se todas
    /// estão planejadas ou não há entregas; Em execução nos outros casos.
    /// </summary>
    public static EstadoMarco EstadoDe(IEnumerable<EstadoEntrega> estadosDasEntregas)
    {
        var estados = estadosDasEntregas.ToList();
        if (estados.Count > 0 && estados.All(e => e == EstadoEntrega.Aprovada)) return EstadoMarco.Concluido;
        if (estados.All(e => e == EstadoEntrega.Planejada)) return EstadoMarco.Planejado;
        return EstadoMarco.EmExecucao;
    }
}

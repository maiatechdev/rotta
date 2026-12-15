using Rotta.Domain.Comum;

namespace Rotta.Domain.Projetos;

/// <summary>
/// O que é produzido num marco. O estado é gravado; "Atrasada" é calculada.
/// Ciclo: Planejada → Em execução → Aguardando aprovação → Aprovada, com
/// Aguardando aprovação → Devolvida → Em execução.
/// Quem pode agir (pesquisador do projeto, representante da empresa) é verificado no caso de uso;
/// aqui ficam as regras de estado.
/// </summary>
public class Entrega
{
    public string Id { get; private set; } = default!;
    public string ProjetoId { get; private set; } = default!;
    public string MarcoId { get; private set; } = default!;
    public string Titulo { get; private set; } = default!;
    public string Descricao { get; private set; } = default!;
    public string ResponsavelId { get; private set; } = default!;
    public DateOnly Prazo { get; private set; }
    public EstadoEntrega Estado { get; private set; }

    private readonly List<Evidencia> _evidencias = [];
    public IReadOnlyCollection<Evidencia> Evidencias => _evidencias;

    private readonly List<Comentario> _comentarios = [];
    public IReadOnlyCollection<Comentario> Comentarios => _comentarios;

    private readonly List<Decisao> _decisoes = [];
    public IReadOnlyCollection<Decisao> Decisoes => _decisoes;

    private Entrega() { }

    public Entrega(string id, string projetoId, string marcoId, string titulo, string descricao, string responsavelId, DateOnly prazo)
    {
        if (string.IsNullOrWhiteSpace(titulo)) throw new RegraVioladaException("Escreva o título da entrega.");

        Id = id;
        ProjetoId = projetoId;
        MarcoId = marcoId;
        Titulo = titulo.Trim();
        Descricao = descricao.Trim();
        ResponsavelId = responsavelId;
        Prazo = prazo;
        Estado = EstadoEntrega.Planejada;
    }

    /// <summary>Estados em que o pesquisador pode registrar evidência.</summary>
    public static readonly IReadOnlySet<EstadoEntrega> EstadosQueAceitamEvidencia =
        new HashSet<EstadoEntrega> { EstadoEntrega.Planejada, EstadoEntrega.EmExecucao, EstadoEntrega.Devolvida };

    public bool AceitaEvidencia => EstadosQueAceitamEvidencia.Contains(Estado);

    public bool AguardaDecisao => Estado == EstadoEntrega.AguardandoAprovacao;

    /// <summary>Prazo vencido e entrega ainda não aprovada. Nunca é gravado.</summary>
    public bool EstaAtrasada(DateOnly hoje) => Estado != EstadoEntrega.Aprovada && Prazo < hoje;

    /// <summary>
    /// Entra na prestação de contas o que vence até o fim do período ou já tem evidência.
    /// Regra provisória, mantida por decisão de 15/12/2026 até a validação com os financiadores (#41).
    /// </summary>
    public bool EntraNoPeriodo(DateOnly fimDoPeriodo) => Prazo <= fimDoPeriodo || _evidencias.Count > 0;

    /// <summary>Começa a execução: de Planejada, ou de volta depois de uma devolução.</summary>
    public void Iniciar()
    {
        if (Estado is not (EstadoEntrega.Planejada or EstadoEntrega.Devolvida))
            throw new RegraVioladaException("Esta entrega não pode voltar para execução no estado atual. Atualize a página para ver o estado atual.");
        Estado = EstadoEntrega.EmExecucao;
    }

    /// <summary>Registra a evidência e manda a entrega para aprovação.</summary>
    public void RegistrarEvidencia(Evidencia evidencia)
    {
        if (!AceitaEvidencia)
            throw new RegraVioladaException("Esta entrega já foi enviada para aprovação. Atualize a página para ver o estado atual.");
        if (evidencia.EntregaId != Id)
            throw new ArgumentException("A evidência é de outra entrega.", nameof(evidencia));

        _evidencias.Add(evidencia);
        Estado = EstadoEntrega.AguardandoAprovacao;
    }

    public Decisao Aprovar(string id, string porId, DateTimeOffset em) => Decidir(id, TipoDecisao.Aprovada, porId, null, em);

    public Decisao Devolver(string id, string porId, string motivo, DateTimeOffset em) => Decidir(id, TipoDecisao.Devolvida, porId, motivo, em);

    private Decisao Decidir(string id, TipoDecisao tipo, string porId, string? motivo, DateTimeOffset em)
    {
        if (!AguardaDecisao)
            throw new RegraVioladaException("Esta entrega não está mais aguardando aprovação. Atualize a página para ver o estado atual.");
        if (tipo == TipoDecisao.Devolvida && string.IsNullOrWhiteSpace(motivo))
            throw new RegraVioladaException("Escreva o que precisa mudar para devolver a entrega.");

        var decisao = new Decisao(id, Id, tipo, porId, motivo?.Trim(), em);
        _decisoes.Add(decisao);
        Estado = tipo == TipoDecisao.Aprovada ? EstadoEntrega.Aprovada : EstadoEntrega.Devolvida;
        return decisao;
    }

    public Comentario Comentar(string id, string autorId, string texto, DateTimeOffset em)
    {
        if (string.IsNullOrWhiteSpace(texto)) throw new RegraVioladaException("Escreva o comentário antes de enviar.");
        var comentario = new Comentario(id, Id, autorId, texto.Trim(), em);
        _comentarios.Add(comentario);
        return comentario;
    }

    /// <summary>A última decisão, se ela ainda vale para o estado atual (aprovação ou devolução vigente).</summary>
    public Decisao? DecisaoVigente =>
        Estado switch
        {
            EstadoEntrega.Aprovada => _decisoes.Where(d => d.Tipo == TipoDecisao.Aprovada).MaxBy(d => d.Em),
            EstadoEntrega.Devolvida => _decisoes.Where(d => d.Tipo == TipoDecisao.Devolvida).MaxBy(d => d.Em),
            _ => null,
        };

    /// <summary>
    /// Só para o seed de demonstração: grava o estado do protótipo sem refazer o ciclo.
    /// Não use em casos de uso.
    /// </summary>
    public void DefinirEstadoDoSeed(EstadoEntrega estado) => Estado = estado;

    /// <summary>Só para o seed: grava uma decisão histórica sem validar o estado.</summary>
    public void RegistrarDecisaoDoSeed(Decisao decisao) => _decisoes.Add(decisao);

    /// <summary>Só para o seed: anexa evidência histórica sem mudar o estado.</summary>
    public void AnexarEvidenciaDoSeed(Evidencia evidencia) => _evidencias.Add(evidencia);

    public static Decisao NovaDecisaoDoSeed(string id, string entregaId, TipoDecisao tipo, string porId, string? motivo, DateTimeOffset em) =>
        new(id, entregaId, tipo, porId, motivo, em);
}

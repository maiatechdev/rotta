using Rotta.Domain.Comum;

namespace Rotta.Domain.Projetos;

/// <summary>Projeto de PD&amp;I. Pertence a um instituto (o tenant) e tem uma empresa parceira.</summary>
public class Projeto
{
    public string Id { get; private set; } = default!;
    public string InstitutoId { get; private set; } = default!;
    public string EmpresaId { get; private set; } = default!;
    public string Nome { get; private set; } = default!;
    public Financiador Financiador { get; private set; }
    public StatusProjeto Status { get; private set; }
    public DateOnly Inicio { get; private set; }
    public DateOnly Fim { get; private set; }
    public int TrlAtual { get; private set; }
    public int TrlMeta { get; private set; }
    public DateOnly ProximaPrestacaoContas { get; private set; }

    private readonly List<Participacao> _participacoes = [];
    public IReadOnlyCollection<Participacao> Participacoes => _participacoes;

    private readonly List<Marco> _marcos = [];
    public IReadOnlyCollection<Marco> Marcos => _marcos;

    private Projeto() { }

    public Projeto(
        string id, string institutoId, string empresaId, string nome, Financiador financiador, StatusProjeto status,
        DateOnly inicio, DateOnly fim, int trlAtual, int trlMeta, DateOnly proximaPrestacaoContas)
    {
        if (fim < inicio) throw new RegraVioladaException("A data de fim precisa ser depois do início.");
        if (trlAtual is < 1 or > 9 || trlMeta is < 1 or > 9) throw new RegraVioladaException("Use TRL de 1 a 9.");
        if (trlMeta < trlAtual) throw new RegraVioladaException("A TRL meta precisa ser igual ou maior que a atual.");

        Id = id;
        InstitutoId = institutoId;
        EmpresaId = empresaId;
        Nome = nome;
        Financiador = financiador;
        Status = status;
        Inicio = inicio;
        Fim = fim;
        TrlAtual = trlAtual;
        TrlMeta = trlMeta;
        ProximaPrestacaoContas = proximaPrestacaoContas;
    }

    public void AdicionarParticipante(string usuarioId)
    {
        if (_participacoes.Any(p => p.UsuarioId == usuarioId)) return;
        _participacoes.Add(new Participacao(Id, usuarioId));
    }

    public Marco AdicionarMarco(string id, string titulo, DateOnly prazo)
    {
        var marco = new Marco(id, Id, _marcos.Count + 1, titulo, prazo);
        _marcos.Add(marco);
        return marco;
    }
}

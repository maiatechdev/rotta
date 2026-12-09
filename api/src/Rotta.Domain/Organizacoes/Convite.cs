using Rotta.Domain.Comum;

namespace Rotta.Domain.Organizacoes;

/// <summary>Convite por e-mail para entrar no instituto com um papel. Expira.</summary>
public class Convite
{
    public static readonly TimeSpan Validade = TimeSpan.FromDays(7);

    public string Id { get; private set; } = default!;
    public string InstitutoId { get; private set; } = default!;
    public string Email { get; private set; } = default!;
    public Papel Papel { get; private set; }
    /// <summary>Só para RepresentanteEmpresa.</summary>
    public string? EmpresaId { get; private set; }
    public string CriadoPorId { get; private set; } = default!;
    public DateTimeOffset EnviadoEm { get; private set; }
    public DateTimeOffset ExpiraEm { get; private set; }
    public DateTimeOffset? AceitoEm { get; private set; }

    private Convite() { }

    public Convite(string id, string institutoId, string email, Papel papel, string? empresaId, string criadoPorId, DateTimeOffset agora)
    {
        if (papel == Papel.RepresentanteEmpresa && empresaId is null)
            throw new RegraVioladaException("Escolha a empresa de quem representa a empresa parceira.");
        if (papel != Papel.RepresentanteEmpresa && empresaId is not null)
            throw new RegraVioladaException("Só quem representa a empresa parceira tem empresa no convite.");

        Id = id;
        InstitutoId = institutoId;
        Email = email.Trim().ToLowerInvariant();
        Papel = papel;
        EmpresaId = empresaId;
        CriadoPorId = criadoPorId;
        EnviadoEm = agora;
        ExpiraEm = agora + Validade;
    }

    public bool Pendente(DateTimeOffset agora) => AceitoEm is null && agora < ExpiraEm;
}

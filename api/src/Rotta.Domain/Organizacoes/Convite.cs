using Rotta.Domain.Comum;

namespace Rotta.Domain.Organizacoes;

/// <summary>
/// Convite para entrar no instituto com um papel. Expira em 7 dias e só pode ser usado uma vez.
/// O link do convite carrega um token aleatório; aqui fica só o hash dele (<see cref="TokenHash"/>),
/// para que quem lê o banco não consiga usar o convite.
/// </summary>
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
    /// <summary>Hash (SHA-256) do token do link vigente. Gerar um link novo invalida o anterior.</summary>
    public string? TokenHash { get; private set; }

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

    /// <summary>Troca o token do link. Só enquanto o convite está pendente.</summary>
    public void DefinirToken(string tokenHash, DateTimeOffset agora)
    {
        GarantirPendente(agora);
        TokenHash = tokenHash;
    }

    /// <summary>
    /// Marca o convite como usado. O hash do token fica, para que reabrir o link diga que o
    /// convite já foi usado, em vez de parecer um link errado.
    /// </summary>
    public void Aceitar(DateTimeOffset agora)
    {
        GarantirPendente(agora);
        AceitoEm = agora;
    }

    private void GarantirPendente(DateTimeOffset agora)
    {
        if (AceitoEm is not null)
            throw new RegraVioladaException("Este convite já foi usado. Entre com o seu e-mail e senha.");
        if (agora >= ExpiraEm)
            throw new RegraVioladaException("Este convite expirou. Peça um convite novo à gestão do projeto.");
    }
}

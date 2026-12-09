using Rotta.Domain.Comum;

namespace Rotta.Domain.Organizacoes;

/// <summary>
/// Usuário em uma organização, com papel e cargo. Uma pessoa pode ter vínculo com mais de
/// uma organização (no máximo um por organização).
/// </summary>
public class Vinculo
{
    public string UsuarioId { get; private set; } = default!;
    public string OrganizacaoId { get; private set; } = default!;
    public Papel Papel { get; private set; }
    public string Cargo { get; private set; } = default!;

    public Organizacao Organizacao { get; private set; } = default!;

    private Vinculo() { }

    internal Vinculo(string usuarioId, string organizacaoId, Papel papel, string cargo)
    {
        UsuarioId = usuarioId;
        OrganizacaoId = organizacaoId;
        Papel = papel;
        Cargo = cargo;
    }
}

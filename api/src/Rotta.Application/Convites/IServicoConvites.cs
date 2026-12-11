namespace Rotta.Application.Convites;

public sealed record AceitePedido(string? Token, string? Nome, string? Cargo, string? Senha);

/// <summary>Conta criada pelo convite: a pessoa entra em seguida com este e-mail e a senha escolhida.</summary>
public sealed record AceiteDto(string Email);

/// <summary>
/// Aceite do convite, por quem ainda não tem conta (rota anônima). O token vem do link; o banco
/// guarda só o hash dele. O convite expira e só pode ser usado uma vez.
/// </summary>
public interface IServicoConvites
{
    /// <summary>
    /// Nulo: nenhum convite com este token (link errado ou trocado por um mais novo), 404.
    /// Convite usado ou expirado: <see cref="Domain.Comum.RegraVioladaException"/> (409).
    /// Nome, cargo ou senha inválidos: <see cref="Comum.DadoInvalidoException"/> (422).
    /// </summary>
    Task<AceiteDto?> AceitarAsync(AceitePedido pedido, CancellationToken ct);
}

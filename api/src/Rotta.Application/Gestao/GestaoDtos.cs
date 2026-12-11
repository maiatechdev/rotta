using System.Text.Json.Serialization;

namespace Rotta.Application.Gestao;

// Pedidos e respostas da gestão (#61), no formato de docs/api/openapi.yaml.
// Os campos dos pedidos são anuláveis: o que faltar vira 422 com mensagem, não erro de leitura.

public sealed record MarcoPedido(string? Titulo, string? Prazo);

public sealed record NovoProjetoPedido(
    string? Modelo,
    string? Nome,
    string? Inicio,
    string? Fim,
    int? TrlAtual,
    int? TrlMeta,
    string? ProximaPrestacaoContas,
    IReadOnlyList<MarcoPedido>? Marcos,
    string? EmpresaNome,
    string? EmailConvite);

public sealed record NovaEntregaPedido(string? MarcoId, string? Titulo, string? Descricao, string? ResponsavelId, string? Prazo);

public sealed record NovoConvitePedido(string? Email, string? Papel, string? EmpresaId);

/// <summary>Membro: pessoa com quantos projetos ela enxerga.</summary>
public sealed record MembroDto(
    string Id,
    string Email,
    string Nome,
    string Cargo,
    string Papel,
    string Organizacao,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? EmpresaId,
    int Projetos);

public sealed record ConviteDto(
    string Id,
    string Email,
    string Papel,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? EmpresaNome,
    string EnviadoEm,
    string ExpiraEm);

public sealed record OrganizacaoDto(IReadOnlyList<MembroDto> Membros, IReadOnlyList<ConviteDto> Convites);

/// <summary>Link do convite. O token só existe aqui: o banco guarda o hash.</summary>
public sealed record LinkConviteDto(string Token, string ExpiraEm);

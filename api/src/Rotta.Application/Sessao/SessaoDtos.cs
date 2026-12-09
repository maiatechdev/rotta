using System.Text.Json.Serialization;

namespace Rotta.Application.Sessao;

/// <summary>Pessoa no formato do contrato (schema Pessoa de docs/api/openapi.yaml).</summary>
public sealed record PessoaDto(
    string Id,
    string Email,
    string Nome,
    string Cargo,
    string Papel,
    string Organizacao,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? EmpresaId);

/// <summary>Sessão no formato do contrato: quem está logado e o "hoje" do servidor.</summary>
public sealed record SessaoDto(PessoaDto Usuario, string Hoje);

public enum ResultadoEntrada { Sucesso, CredenciaisInvalidas }

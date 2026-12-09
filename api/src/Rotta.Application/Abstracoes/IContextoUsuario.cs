using Rotta.Domain.Comum;

namespace Rotta.Application.Abstracoes;

/// <summary>
/// Quem está fazendo a requisição, lido só da sessão no servidor. É a base do isolamento:
/// os filtros globais do banco usam este contexto para decidir o que cada pessoa enxerga.
/// Sem usuário (requisição anônima, seed, tarefas internas), nada de projeto é visível.
/// </summary>
public interface IContextoUsuario
{
    string? UsuarioId { get; }

    /// <summary>Organização do vínculo ativo: o instituto (gestão e pesquisa) ou a empresa (representante).</summary>
    string? OrganizacaoId { get; }

    Papel? Papel { get; }

    bool Autenticado => UsuarioId is not null && OrganizacaoId is not null && Papel is not null;
}

/// <summary>Contexto vazio: ninguém logado. Padrão fora de uma requisição HTTP.</summary>
public sealed class ContextoSemUsuario : IContextoUsuario
{
    public string? UsuarioId => null;
    public string? OrganizacaoId => null;
    public Papel? Papel => null;
}

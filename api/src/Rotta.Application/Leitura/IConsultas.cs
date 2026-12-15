using Rotta.Domain.Comum;

namespace Rotta.Application.Leitura;

/// <summary>
/// Leituras das telas. A visibilidade vem dos filtros globais do banco (isolamento);
/// aqui ficam só as permissões por papel e os números derivados (atrasada, estado do marco).
/// Nulo significa "não existe ou a pessoa não pode ver": a API responde 404.
/// </summary>
public interface IConsultas
{
    /// <summary>Só GestorPMO. Outros papéis: <see cref="Comum.SemPermissaoException"/>.</summary>
    Task<VisaoGeralDto> VisaoGeralAsync(CancellationToken ct);

    Task<IReadOnlyList<ProjetoResumoDto>> ProjetosAsync(Financiador? financiador, StatusProjeto? status, CancellationToken ct);

    Task<ProjetoDetalheDto?> ProjetoAsync(string id, CancellationToken ct);

    /// <summary>Relatório do período (#62). Quem enxerga o projeto; nulo quando não enxerga.</summary>
    Task<RelatorioDto?> RelatorioAsync(string projetoId, CancellationToken ct);

    Task<EntregaDto?> EntregaAsync(string id, CancellationToken ct);

    Task<IReadOnlyList<EntregaPessoalDto>> MinhasEntregasAsync(CancellationToken ct);

    /// <summary>
    /// As pessoas que quem está logado pode ver, para a interface mostrar nomes em vez de ids:
    /// quem participa dos projetos visíveis, a própria pessoa e, para a gestão, o instituto todo.
    /// </summary>
    Task<IReadOnlyList<Sessao.PessoaDto>> PessoasAsync(CancellationToken ct);
}

namespace Rotta.Application.Sessao;

/// <summary>
/// Entrar, sair e dizer quem está logado. A identidade vem só da sessão (cookie),
/// nunca de um cabeçalho do navegador.
/// </summary>
public interface IServicoSessao
{
    /// <summary>
    /// Confere e-mail e senha e cria a sessão. Para e-mail inexistente e senha errada o
    /// resultado é o mesmo, para não revelar quais e-mails existem.
    /// </summary>
    Task<(ResultadoEntrada Resultado, SessaoDto? Sessao)> EntrarAsync(string email, string senha, CancellationToken ct);

    Task SairAsync();

    /// <summary>Sessão do usuário logado, ou nulo se a conta não existe mais.</summary>
    Task<SessaoDto?> ObterAsync(string usuarioId, string? organizacaoId, CancellationToken ct);
}

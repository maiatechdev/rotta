namespace Rotta.Application.Comum;

/// <summary>Autenticado, mas o papel não permite a ação. A API responde 403.</summary>
public sealed class SemPermissaoException(string? mensagem = null) : Exception(mensagem ?? "Seu papel não permite esta ação.");

/// <summary>Dado enviado não passa na validação (campo vazio, valor fora da lista). A API responde 422.</summary>
public sealed class DadoInvalidoException(string mensagem) : Exception(mensagem);

namespace Rotta.Application.Comum;

/// <summary>Autenticado, mas o papel não permite a ação. A API responde 403.</summary>
public sealed class SemPermissaoException(string? mensagem = null) : Exception(mensagem ?? "Seu papel não permite esta ação.");

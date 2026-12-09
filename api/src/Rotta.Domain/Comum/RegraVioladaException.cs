namespace Rotta.Domain.Comum;

/// <summary>
/// Uma regra de negócio impediu a ação (por exemplo, decidir uma entrega que não está
/// aguardando aprovação). A API traduz em 409 ou 422, com a mensagem para a interface.
/// </summary>
public sealed class RegraVioladaException(string mensagem) : Exception(mensagem);

namespace Rotta.Domain.Comum;

/// <summary>
/// Os ids são texto, como no contrato da API. O seed usa os ids legíveis do protótipo
/// ("baterias", "bat-e1"); registros novos recebem um id gerado aqui.
/// </summary>
public static class Ids
{
    public static string Novo() => Guid.CreateVersion7().ToString("N");
}

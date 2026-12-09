namespace Rotta.Infrastructure.Identidade;

/// <summary>Claims que a Rotta grava no cookie de sessão, além do id do usuário.</summary>
public static class ReivindicacoesRotta
{
    /// <summary>Organização do vínculo ativo.</summary>
    public const string Organizacao = "rotta:organizacao";

    /// <summary>Papel no vínculo ativo (GestorPMO, Pesquisador ou RepresentanteEmpresa).</summary>
    public const string Papel = "rotta:papel";
}

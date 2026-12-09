namespace Rotta.Domain.Comum;

/// <summary>
/// Rótulo de cada valor de enum, igual ao contrato da API. É o texto gravado no banco
/// e o que a API devolve ao front.
/// </summary>
public static class Rotulos
{
    public static readonly IReadOnlyDictionary<TipoOrganizacao, string> TipoOrganizacao = new Dictionary<TipoOrganizacao, string>
    {
        [Comum.TipoOrganizacao.Instituto] = "Instituto",
        [Comum.TipoOrganizacao.Empresa] = "Empresa",
    };

    public static readonly IReadOnlyDictionary<Papel, string> Papel = new Dictionary<Papel, string>
    {
        [Comum.Papel.GestorPMO] = "GestorPMO",
        [Comum.Papel.Pesquisador] = "Pesquisador",
        [Comum.Papel.RepresentanteEmpresa] = "RepresentanteEmpresa",
    };

    public static readonly IReadOnlyDictionary<Financiador, string> Financiador = new Dictionary<Financiador, string>
    {
        [Comum.Financiador.EMBRAPII] = "EMBRAPII",
        [Comum.Financiador.ANP] = "ANP",
        [Comum.Financiador.Generico] = "Genérico",
    };

    public static readonly IReadOnlyDictionary<StatusProjeto, string> StatusProjeto = new Dictionary<StatusProjeto, string>
    {
        [Comum.StatusProjeto.Planejado] = "Planejado",
        [Comum.StatusProjeto.EmExecucao] = "Em execução",
        [Comum.StatusProjeto.Concluindo] = "Concluindo",
        [Comum.StatusProjeto.Concluido] = "Concluído",
    };

    public static readonly IReadOnlyDictionary<EstadoEntrega, string> EstadoEntrega = new Dictionary<EstadoEntrega, string>
    {
        [Comum.EstadoEntrega.Planejada] = "Planejada",
        [Comum.EstadoEntrega.EmExecucao] = "Em execução",
        [Comum.EstadoEntrega.AguardandoAprovacao] = "Aguardando aprovação",
        [Comum.EstadoEntrega.Devolvida] = "Devolvida",
        [Comum.EstadoEntrega.Aprovada] = "Aprovada",
    };

    public static readonly IReadOnlyDictionary<EstadoMarco, string> EstadoMarco = new Dictionary<EstadoMarco, string>
    {
        [Comum.EstadoMarco.Planejado] = "Planejado",
        [Comum.EstadoMarco.EmExecucao] = "Em execução",
        [Comum.EstadoMarco.Concluido] = "Concluído",
    };

    public static readonly IReadOnlyDictionary<TipoDecisao, string> TipoDecisao = new Dictionary<TipoDecisao, string>
    {
        [Comum.TipoDecisao.Aprovada] = "Aprovada",
        [Comum.TipoDecisao.Devolvida] = "Devolvida",
    };
}

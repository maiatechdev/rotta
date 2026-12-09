namespace Rotta.Domain.Comum;

// Os valores gravados no banco são os rótulos do contrato da API (src/domain/tipos.ts),
// convertidos em Rotta.Infrastructure e protegidos por CHECK.

public enum TipoOrganizacao { Instituto, Empresa }

public enum Papel { GestorPMO, Pesquisador, RepresentanteEmpresa }

public enum Financiador { EMBRAPII, ANP, Generico }

public enum StatusProjeto { Planejado, EmExecucao, Concluindo, Concluido }

/// <summary>Estado gravado da entrega. "Atrasada" não é gravado: é calculado.</summary>
public enum EstadoEntrega { Planejada, EmExecucao, AguardandoAprovacao, Devolvida, Aprovada }

public enum EstadoMarco { Planejado, EmExecucao, Concluido }

public enum TipoDecisao { Aprovada, Devolvida }

export type Papel = 'GestorPMO' | 'Pesquisador' | 'RepresentanteEmpresa'

export type Financiador = 'EMBRAPII' | 'ANP' | 'Genérico'

export type StatusProjeto = 'Planejado' | 'Em execução' | 'Concluindo' | 'Concluído'

/** Estado gravado da entrega. "Atrasada" não é gravado: é calculado (ver estados.ts). */
export type EstadoEntrega =
  | 'Planejada'
  | 'Em execução'
  | 'Aguardando aprovação'
  | 'Devolvida'
  | 'Aprovada'

export type EstadoMarco = 'Planejado' | 'Em execução' | 'Concluído'

/** Datas em ISO curto: AAAA-MM-DD. */
export type DataISO = string

export interface Pessoa {
  id: string
  email: string
  nome: string
  cargo: string
  papel: Papel
  organizacao: string
  /** Só para RepresentanteEmpresa: a empresa que ele enxerga. */
  empresaId?: string
}

/** Resposta de POST e GET /api/sessao: quem está logado e o "hoje" das regras de prazo. */
export interface Sessao {
  usuario: Pessoa
  /** Hoje do servidor. No ambiente de demonstração é uma data de referência fixa. */
  hoje: DataISO
}

export interface Empresa {
  id: string
  nome: string
}

export interface Evidencia {
  id: string
  nomeArquivo: string
  tamanhoKb: number
  descricao: string
  enviadaPor: string
  enviadaEm: DataISO
}

export interface Comentario {
  id: string
  autorId: string
  texto: string
  criadoEm: DataISO
}

export interface EventoHistorico {
  id: string
  entregaId?: string
  projetoId: string
  texto: string
  em: DataISO
}

export interface Entrega {
  id: string
  projetoId: string
  marcoId: string
  titulo: string
  descricao: string
  responsavelId: string
  prazo: DataISO
  estado: EstadoEntrega
  evidencias: Evidencia[]
  comentarios: Comentario[]
  /** Quem aprovou e quando. Só existe com o estado Aprovada. */
  aprovacao?: { porId: string; em: DataISO }
  /** Última devolução da empresa. Só existe com o estado Devolvida. */
  devolucao?: { porId: string; em: DataISO; motivo: string }
}

export interface Marco {
  id: string
  projetoId: string
  ordem: number
  titulo: string
  prazo: DataISO
}

export interface Projeto {
  id: string
  nome: string
  empresaId: string
  financiador: Financiador
  status: StatusProjeto
  inicio: DataISO
  fim: DataISO
  trlAtual: number
  trlMeta: number
  proximaPrestacaoContas: DataISO
  participantesIds: string[]
}

/** Projeto com os números derivados que as listas e a visão geral mostram. */
export interface ProjetoResumo extends Projeto {
  empresaNome: string
  totalMarcos: number
  marcosConcluidos: number
  totalEntregas: number
  entregasAprovadas: number
  entregasAtrasadas: number
  /** Entregas na fila de decisão da empresa. */
  aguardandoAprovacao: number
  proximoPrazo: DataISO | null
}

/** O que o assistente de novo projeto envia. */
export interface NovoProjeto {
  modelo: Exclude<Financiador, 'ANP'>
  nome: string
  inicio: DataISO
  fim: DataISO
  trlAtual: number
  trlMeta: number
  proximaPrestacaoContas: DataISO
  marcos: Array<{ titulo: string; prazo: DataISO }>
  empresaNome: string
  emailConvite: string
}

export interface Membro extends Pessoa {
  /** Quantos projetos a pessoa enxerga. */
  projetos: number
}

export interface Convite {
  id: string
  email: string
  papel: Papel
  /** Só para RepresentanteEmpresa. */
  empresaNome?: string
  enviadoEm: DataISO
  expiraEm: DataISO
}

/** O convite recém-criado, com o token do link (só nesta resposta). */
export interface ConviteCriado extends Convite {
  token: string
}

export interface LinkConvite {
  token: string
  expiraEm: DataISO
}

export interface AceiteConvite {
  token: string
  nome: string
  cargo: string
  senha: string
}

export interface ContaCriada {
  email: string
}

export interface Organizacao {
  membros: Membro[]
  convites: Convite[]
}

export interface NovoConvite {
  email: string
  papel: Papel
  empresaId?: string
}

/** Entrega de quem está logado, com o projeto a que pertence. */
export interface EntregaPessoal {
  id: string
  titulo: string
  projetoId: string
  projetoNome: string
  estado: EstadoEntrega
  prazo: DataISO
  /** Só na entrega devolvida: o que a empresa pediu. */
  motivoDevolucao: string | null
}

export interface NovaEntrega {
  marcoId: string
  titulo: string
  descricao: string
  responsavelId: string
  prazo: DataISO
}

export interface MarcoDetalhe extends Marco {
  estado: EstadoMarco
  entregas: Entrega[]
}

export interface ProjetoDetalhe extends ProjetoResumo {
  marcos: MarcoDetalhe[]
  participantes: Pessoa[]
  historico: EventoHistorico[]
}

export interface VisaoGeral {
  projetosAtivos: number
  aguardandoAprovacao: number
  atrasadas: number
  proximaPrestacao: {
    projetoId: string
    projetoNome: string
    financiador: Financiador
    data: DataISO
    entregasAprovadas: number
    totalEntregas: number
  } | null
  atrasos: Array<{ entrega: Entrega; projetoNome: string }>
  aguardando: Array<{ entrega: Entrega; projetoNome: string }>
  proximosPrazos: Array<{ entrega: Entrega; projetoNome: string }>
  atividade: EventoHistorico[]
}

/** Relatório do período (T8), montado no servidor (#62). */
export interface Relatorio {
  projeto: ProjetoResumo
  periodo: { inicio: DataISO; fim: DataISO }
  geradoEm: DataISO
  /** Números só das entregas que entram no período. */
  resumo: {
    entregasAprovadas: number
    totalEntregas: number
    evidencias: number
    marcosConcluidos: number
    totalMarcos: number
    entregasAtrasadas: number
    aprovadasAposPrazo: number
  }
  /** Marcos com entrega no período, só com essas entregas; o estado do marco considera todas. */
  marcos: MarcoDetalhe[]
  pendencias: { naoAprovadas: number; semEvidencia: number }
  /** O que ainda não entra neste período, à parte, sem contar como pendência. */
  proximosPeriodos: Array<{ id: string; marcoOrdem: number; titulo: string; prazo: DataISO }>
}

import type {
  Comentario,
  Empresa,
  Entrega,
  EstadoEntrega,
  EventoHistorico,
  Evidencia,
  Marco,
  Pessoa,
  Projeto,
} from '@/domain/tipos'

/** "Hoje" da API simulada: o mesmo da data de referência do servidor em desenvolvimento. */
export const HOJE_DEMO = '2026-12-01'

/** Dados fictícios. Nenhum nome aqui é de pessoa, empresa ou instituição real. */

export const EMPRESAS: Empresa[] = [
  { id: 'emp-horizonte', nome: 'Montadora Horizonte S.A.' },
  { id: 'emp-mare', nome: 'Petroquímica Maré Alta S.A.' },
  { id: 'emp-vale', nome: 'Metalúrgica Vale Claro Ltda.' },
]

const ICT = 'Instituto de Tecnologia Exemplo'

export const PESSOAS: Pessoa[] = [
  { id: 'marina', email: 'marina@instituto.exemplo', nome: 'Marina Duarte', cargo: 'Gestora do PMO', papel: 'GestorPMO', organizacao: ICT },
  { id: 'rafael', email: 'rafael@instituto.exemplo', nome: 'Rafael Nogueira', cargo: 'Pesquisador e líder técnico', papel: 'Pesquisador', organizacao: ICT },
  { id: 'julia', email: 'julia@instituto.exemplo', nome: 'Júlia Barreto', cargo: 'Pesquisadora', papel: 'Pesquisador', organizacao: ICT },
  {
    id: 'carlos', email: 'carlos@empresa.exemplo',
    nome: 'Carlos Medeiros',
    cargo: 'Engenheiro de baterias',
    papel: 'RepresentanteEmpresa',
    organizacao: 'Montadora Horizonte S.A.',
    empresaId: 'emp-horizonte',
  },
  {
    id: 'helena', email: 'helena@empresa.exemplo',
    nome: 'Helena Prado',
    cargo: 'Coordenadora de integridade',
    papel: 'RepresentanteEmpresa',
    organizacao: 'Petroquímica Maré Alta S.A.',
    empresaId: 'emp-mare',
  },
  {
    id: 'otavio', email: 'otavio@empresa.exemplo',
    nome: 'Otávio Lacerda',
    cargo: 'Gerente de qualidade',
    papel: 'RepresentanteEmpresa',
    organizacao: 'Metalúrgica Vale Claro Ltda.',
    empresaId: 'emp-vale',
  },
]

/** Senha de todas as contas da demonstração. */
export const SENHA_DEMO = 'rotta2026'

export const PROJETOS: Projeto[] = [
  {
    id: 'baterias',
    nome: 'Sistema de diagnóstico de baterias para veículos elétricos',
    empresaId: 'emp-horizonte',
    financiador: 'EMBRAPII',
    status: 'Em execução',
    inicio: '2026-08-03',
    fim: '2027-07-30',
    trlAtual: 3,
    trlMeta: 6,
    proximaPrestacaoContas: '2027-01-31',
    participantesIds: ['marina', 'rafael', 'julia', 'carlos'],
  },
  {
    id: 'corrosao',
    nome: 'Monitoramento de corrosão em dutos submarinos',
    empresaId: 'emp-mare',
    financiador: 'ANP',
    status: 'Em execução',
    inicio: '2026-05-04',
    fim: '2027-10-29',
    trlAtual: 4,
    trlMeta: 7,
    proximaPrestacaoContas: '2027-03-15',
    participantesIds: ['marina', 'julia', 'helena'],
  },
  {
    id: 'soldas',
    nome: 'Plataforma de inspeção visual de soldas',
    empresaId: 'emp-vale',
    financiador: 'Genérico',
    status: 'Planejado',
    inicio: '2027-02-01',
    fim: '2027-12-17',
    trlAtual: 2,
    trlMeta: 5,
    proximaPrestacaoContas: '2027-06-30',
    participantesIds: ['marina', 'rafael', 'otavio'],
  },
  {
    id: 'composito',
    nome: 'Compósito leve para carcaça de bateria',
    empresaId: 'emp-horizonte',
    financiador: 'EMBRAPII',
    status: 'Concluindo',
    inicio: '2026-01-12',
    fim: '2026-12-18',
    trlAtual: 5,
    trlMeta: 6,
    proximaPrestacaoContas: '2027-01-31',
    participantesIds: ['marina', 'julia', 'carlos'],
  },
]

export const MARCOS: Marco[] = [
  { id: 'bat-m1', projetoId: 'baterias', ordem: 1, titulo: 'Requisitos e plano de ensaios', prazo: '2026-12-15' },
  { id: 'bat-m2', projetoId: 'baterias', ordem: 2, titulo: 'Bancada e coleta de dados', prazo: '2027-01-22' },
  { id: 'bat-m3', projetoId: 'baterias', ordem: 3, titulo: 'Modelo de diagnóstico', prazo: '2027-05-31' },
  { id: 'bat-m4', projetoId: 'baterias', ordem: 4, titulo: 'Protótipo integrado (TRL 6)', prazo: '2027-07-30' },

  { id: 'cor-m1', projetoId: 'corrosao', ordem: 1, titulo: 'Seleção de sensores', prazo: '2026-09-30' },
  { id: 'cor-m2', projetoId: 'corrosao', ordem: 2, titulo: 'Ensaio em tanque', prazo: '2027-02-26' },
  { id: 'cor-m3', projetoId: 'corrosao', ordem: 3, titulo: 'Modelo de previsão', prazo: '2027-07-30' },
  { id: 'cor-m4', projetoId: 'corrosao', ordem: 4, titulo: 'Piloto em campo', prazo: '2027-10-29' },

  { id: 'sol-m1', projetoId: 'soldas', ordem: 1, titulo: 'Levantamento de defeitos', prazo: '2027-03-31' },
  { id: 'sol-m2', projetoId: 'soldas', ordem: 2, titulo: 'Base de imagens', prazo: '2027-06-30' },
  { id: 'sol-m3', projetoId: 'soldas', ordem: 3, titulo: 'Classificador', prazo: '2027-09-30' },
  { id: 'sol-m4', projetoId: 'soldas', ordem: 4, titulo: 'Validação na linha', prazo: '2027-12-17' },

  { id: 'cmp-m1', projetoId: 'composito', ordem: 1, titulo: 'Formulação do laminado', prazo: '2026-03-31' },
  { id: 'cmp-m2', projetoId: 'composito', ordem: 2, titulo: 'Corpos de prova', prazo: '2026-06-30' },
  { id: 'cmp-m3', projetoId: 'composito', ordem: 3, titulo: 'Ensaios mecânicos', prazo: '2026-09-30' },
  { id: 'cmp-m4', projetoId: 'composito', ordem: 4, titulo: 'Protótipo da carcaça', prazo: '2026-12-18' },
]

function entrega(
  id: string,
  marcoId: string,
  titulo: string,
  responsavelId: string,
  prazo: string,
  estado: EstadoEntrega,
  descricao = '',
  evidencias: Evidencia[] = [],
  comentarios: Comentario[] = [],
): Entrega {
  const projetoId = MARCOS.find((m) => m.id === marcoId)?.projetoId ?? ''
  return { id, projetoId, marcoId, titulo, descricao, responsavelId, prazo, estado, evidencias, comentarios }
}

function ev(id: string, nomeArquivo: string, tamanhoKb: number, descricao: string, enviadaPor: string, enviadaEm: string): Evidencia {
  return { id, nomeArquivo, tamanhoKb, descricao, enviadaPor, enviadaEm }
}

export const ENTREGAS: Entrega[] = [
  // Projeto principal: 1 aprovada, 1 devolvida, 1 aguardando, 1 atrasada, 2 em execução ou planejadas
  entrega('bat-e1', 'bat-m1', 'Levantamento de requisitos da bateria', 'rafael', '2026-11-20', 'Aprovada',
    'Requisitos elétricos, térmicos e de segurança das células de teste, levantados com a equipe da empresa parceira.',
    [
      ev('ev1', 'Especificação de requisitos v1.pdf', 1840, 'Requisitos consolidados após a reunião de alinhamento.', 'rafael', '2026-11-17'),
      ev('ev2', 'Ata de reunião de alinhamento 12-11.pdf', 312, 'Ata com as decisões da reunião de 12/11.', 'rafael', '2026-11-13'),
    ],
    [{ id: 'c1', autorId: 'carlos', texto: 'Requisitos de temperatura conferem com o nosso padrão interno. Aprovado.', criadoEm: '2026-11-19' }],
  ),
  entrega('bat-e2', 'bat-m1', 'Plano de ensaios de bancada', 'julia', '2026-12-08', 'Aguardando aprovação',
    'Sequência de ensaios de carga, descarga e envelhecimento acelerado, com critérios de parada.',
    [ev('ev3', 'Plano de ensaios v3.pdf', 2210, 'Versão com os critérios de parada revisados.', 'julia', '2026-11-28')],
  ),
  entrega('bat-e3', 'bat-m2', 'Montagem da bancada de ensaio', 'rafael', '2026-12-11', 'Devolvida',
    'Bancada com fonte programável, carga eletrônica e câmara térmica, pronta para o primeiro ciclo.',
    [ev('ev4', 'Fotos da bancada montada.pdf', 4630, 'Registro fotográfico da montagem.', 'rafael', '2026-11-26')],
    [{ id: 'c2', autorId: 'carlos', texto: 'Faltou o diagrama de aterramento. Anexe o diagrama e envie de novo.', criadoEm: '2026-11-30' }],
  ),
  entrega('bat-e4', 'bat-m2', 'Base de dados de ciclos de carga', 'rafael', '2026-11-27', 'Em execução',
    'Registros de carga e descarga das células ensaiadas, com temperatura e tensão por ciclo.'),
  entrega('bat-e5', 'bat-m3', 'Modelo de estimativa de estado de saúde', 'julia', '2027-04-30', 'Em execução',
    'Modelo que estima o estado de saúde da bateria a partir dos ciclos registrados.'),
  entrega('bat-e6', 'bat-m3', 'Validação do modelo em bancada', 'julia', '2027-05-31', 'Planejada'),
  entrega('bat-e7', 'bat-m4', 'Integração no veículo de teste', 'rafael', '2027-06-30', 'Planejada'),
  entrega('bat-e8', 'bat-m4', 'Relatório final e transferência', 'rafael', '2027-07-30', 'Planejada'),

  // Corrosão (ANP)
  entrega('cor-e1', 'cor-m1', 'Comparativo de sensores', 'julia', '2026-09-15', 'Aprovada', '', [ev('ev5', 'Comparativo de sensores v2.pdf', 1520, 'Seis sensores comparados em bancada.', 'julia', '2026-09-12')]),
  entrega('cor-e2', 'cor-m1', 'Especificação do sensor escolhido', 'julia', '2026-09-30', 'Aprovada', '', [ev('ev6', 'Especificação do sensor.pdf', 980, 'Sensor selecionado e justificativa.', 'julia', '2026-09-28')]),
  entrega('cor-e3', 'cor-m2', 'Montagem do tanque de ensaio', 'julia', '2026-12-18', 'Em execução'),
  entrega('cor-e4', 'cor-m2', 'Relatório do primeiro ensaio', 'julia', '2027-02-26', 'Planejada'),
  entrega('cor-e5', 'cor-m3', 'Modelo de previsão de taxa de corrosão', 'julia', '2027-06-30', 'Planejada'),
  entrega('cor-e6', 'cor-m3', 'Validação com dados de campo', 'julia', '2027-07-30', 'Planejada'),
  entrega('cor-e7', 'cor-m4', 'Instalação do piloto', 'julia', '2027-09-30', 'Planejada'),
  entrega('cor-e8', 'cor-m4', 'Relatório do piloto', 'julia', '2027-10-29', 'Planejada'),

  // Soldas (Genérico, ainda planejado)
  ...[
    ['sol-e1', 'sol-m1', 'Catálogo de defeitos de solda', '2027-03-15'],
    ['sol-e2', 'sol-m1', 'Critérios de aceitação', '2027-03-31'],
    ['sol-e3', 'sol-m2', 'Coleta de imagens na linha', '2027-05-31'],
    ['sol-e4', 'sol-m2', 'Rotulagem da base', '2027-06-30'],
    ['sol-e5', 'sol-m3', 'Primeiro classificador', '2027-08-31'],
    ['sol-e6', 'sol-m3', 'Avaliação de desempenho', '2027-09-30'],
    ['sol-e7', 'sol-m4', 'Piloto na linha de produção', '2027-11-30'],
    ['sol-e8', 'sol-m4', 'Relatório de validação', '2027-12-17'],
  ].map(([id, marcoId, titulo, prazo]) => entrega(id!, marcoId!, titulo!, 'rafael', prazo!, 'Planejada')),

  // Compósito (quase concluído)
  entrega('cmp-e1', 'cmp-m1', 'Formulação inicial do laminado', 'julia', '2026-03-20', 'Aprovada'),
  entrega('cmp-e2', 'cmp-m1', 'Ficha técnica dos insumos', 'julia', '2026-03-31', 'Aprovada'),
  entrega('cmp-e3', 'cmp-m2', 'Corpos de prova lote 1', 'julia', '2026-05-29', 'Aprovada'),
  entrega('cmp-e4', 'cmp-m2', 'Relatório de fabricação', 'julia', '2026-06-30', 'Aprovada'),
  entrega('cmp-e5', 'cmp-m3', 'Ensaios de tração e impacto', 'julia', '2026-09-15', 'Aprovada'),
  entrega('cmp-e6', 'cmp-m3', 'Relatório de ensaios mecânicos', 'julia', '2026-09-30', 'Aprovada'),
  entrega('cmp-e7', 'cmp-m4', 'Carcaça protótipo', 'julia', '2026-12-04', 'Aprovada'),
  entrega('cmp-e8', 'cmp-m4', 'Relatório final do compósito', 'julia', '2026-12-18', 'Em execução'),
]

// Aprovações do seed: quem aprovou é o representante da empresa do projeto.
const DATA_APROVACAO: Record<string, string> = { 'bat-e1': '2026-11-19', 'cmp-e7': '2026-11-27' }
for (const e of ENTREGAS) {
  if (e.estado !== 'Aprovada') continue
  const empresaId = PROJETOS.find((p) => p.id === e.projetoId)?.empresaId
  const porId = PESSOAS.find((p) => p.empresaId === empresaId)?.id ?? 'carlos'
  e.aprovacao = { porId, em: DATA_APROVACAO[e.id] ?? e.prazo }
}

// Nada é aprovado sem prova: as aprovadas de exemplo que não traziam arquivo ganham um registro.
for (const e of ENTREGAS) {
  if (e.estado !== 'Aprovada' || e.evidencias.length > 0 || !e.aprovacao) continue
  const antes = new Date(`${e.aprovacao.em}T00:00:00Z`)
  antes.setUTCDate(antes.getUTCDate() - 2)
  e.evidencias.push(
    ev(`ev-${e.id}`, `${e.titulo} - registro.pdf`, 640, 'Registro da entrega enviado para aprovação.', e.responsavelId, antes.toISOString().slice(0, 10)),
  )
}

// A entrega devolvida do exemplo guarda quem devolveu e por quê.
for (const e of ENTREGAS) {
  const motivo = e.comentarios.at(-1)
  if (e.estado === 'Devolvida' && motivo) e.devolucao = { porId: motivo.autorId, em: motivo.criadoEm, motivo: motivo.texto }
}

export const HISTORICO: EventoHistorico[] = [
  { id: 'h1', projetoId: 'baterias', entregaId: 'bat-e3', texto: 'Carlos devolveu "Montagem da bancada de ensaio"', em: '2026-11-30' },
  { id: 'h2', projetoId: 'baterias', entregaId: 'bat-e2', texto: 'Júlia enviou "Plano de ensaios de bancada" para aprovação', em: '2026-11-28' },
  { id: 'h3', projetoId: 'baterias', entregaId: 'bat-e3', texto: 'Rafael enviou "Montagem da bancada de ensaio" para aprovação', em: '2026-11-26' },
  { id: 'h4', projetoId: 'baterias', entregaId: 'bat-e1', texto: 'Carlos aprovou "Levantamento de requisitos da bateria"', em: '2026-11-19' },
  { id: 'h5', projetoId: 'composito', entregaId: 'cmp-e7', texto: 'Carlos aprovou "Carcaça protótipo"', em: '2026-11-27' },
  { id: 'h6', projetoId: 'corrosao', entregaId: 'cor-e3', texto: 'Júlia iniciou "Montagem do tanque de ensaio"', em: '2026-11-24' },
]

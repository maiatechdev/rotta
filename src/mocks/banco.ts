import { entraNoPeriodo, estadoDoMarco, estaAtrasada, periodoDoRelatorio } from '@/domain/estados'
import type {
  Entrega,
  EventoHistorico,
  Convite,
  ConviteCriado,
  LinkConvite,
  EntregaPessoal,
  Financiador,
  NovaEntrega,
  NovoConvite,
  Organizacao,
  NovoProjeto,
  Pessoa,
  Projeto,
  ProjetoDetalhe,
  ProjetoResumo,
  Relatorio,
  StatusProjeto,
  VisaoGeral,
} from '@/domain/tipos'
import { EMPRESAS, ENTREGAS, HISTORICO, HOJE_DEMO, MARCOS, PESSOAS, PROJETOS } from './dados'

/** Banco em memória. Recarregar a página volta ao estado inicial. */
const estado = {
  entregas: structuredClone(ENTREGAS),
  historico: structuredClone(HISTORICO),
  convites: [
    { id: 'conv-1', email: 'ana.souza@instituto.exemplo', papel: 'Pesquisador', enviadoEm: '2026-11-28', expiraEm: '2026-12-05' },
  ] as Convite[],
  /** Token do link → id do convite. Como na API, gerar um link novo troca o anterior. */
  tokens: new Map<string, string>(),
  /** Senhas de quem entrou por convite (as contas do seed usam a senha da demonstração). */
  senhas: new Map<string, string>(),
}

const VALIDADE_CONVITE_DIAS = 7

function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

function novoToken(conviteId: string): string {
  for (const [token, id] of estado.tokens) if (id === conviteId) estado.tokens.delete(token)
  const token = crypto.randomUUID().replaceAll('-', '')
  estado.tokens.set(token, conviteId)
  return token
}

let contador = 100
const novoId = (prefixo: string) => `${prefixo}-${++contador}`

export function obterPessoa(id: string | null): Pessoa | undefined {
  return PESSOAS.find((p) => p.id === id)
}

function projetoVisivel(projeto: Projeto, usuario: Pessoa): boolean {
  if (usuario.papel === 'GestorPMO') return true
  if (usuario.papel === 'RepresentanteEmpresa') return projeto.empresaId === usuario.empresaId
  return projeto.participantesIds.includes(usuario.id)
}

function resumir(projeto: Projeto): ProjetoResumo {
  const marcos = MARCOS.filter((m) => m.projetoId === projeto.id)
  const entregas = estado.entregas.filter((e) => e.projetoId === projeto.id)
  // O próximo prazo é o primeiro que ainda não venceu; os vencidos já aparecem em entregasAtrasadas (#40).
  const abertas = entregas.filter((e) => e.estado !== 'Aprovada' && e.prazo >= HOJE_DEMO).map((e) => e.prazo).sort()
  return {
    ...projeto,
    empresaNome: EMPRESAS.find((e) => e.id === projeto.empresaId)?.nome ?? '',
    totalMarcos: marcos.length,
    marcosConcluidos: marcos.filter(
      (m) => estadoDoMarco(entregas.filter((e) => e.marcoId === m.id)) === 'Concluído',
    ).length,
    totalEntregas: entregas.length,
    entregasAprovadas: entregas.filter((e) => e.estado === 'Aprovada').length,
    entregasAtrasadas: entregas.filter((e) => estaAtrasada(e, HOJE_DEMO)).length,
    aguardandoAprovacao: entregas.filter((e) => e.estado === 'Aguardando aprovação').length,
    proximoPrazo: abertas[0] ?? null,
  }
}

export function listarProjetos(
  usuario: Pessoa,
  filtros: { financiador?: Financiador; status?: StatusProjeto },
): ProjetoResumo[] {
  return PROJETOS.filter(
    (p) =>
      projetoVisivel(p, usuario) &&
      (!filtros.financiador || p.financiador === filtros.financiador) &&
      (!filtros.status || p.status === filtros.status),
  ).map(resumir)
}

export function obterProjeto(id: string, usuario: Pessoa): ProjetoDetalhe | undefined {
  const projeto = PROJETOS.find((p) => p.id === id)
  if (!projeto || !projetoVisivel(projeto, usuario)) return undefined
  const entregas = estado.entregas.filter((e) => e.projetoId === id)
  return {
    ...resumir(projeto),
    marcos: MARCOS.filter((m) => m.projetoId === id)
      .sort((a, b) => a.ordem - b.ordem)
      .map((m) => {
        const doMarco = entregas.filter((e) => e.marcoId === m.id)
        return { ...m, estado: estadoDoMarco(doMarco), entregas: doMarco }
      }),
    participantes: PESSOAS.filter((p) => projeto.participantesIds.includes(p.id)),
    historico: estado.historico.filter((h) => h.projetoId === id).sort((a, b) => b.em.localeCompare(a.em)),
  }
}

/** Relatório do período, com as mesmas regras do servidor (Consultas.RelatorioAsync). */
export function obterRelatorio(id: string, usuario: Pessoa): Relatorio | undefined {
  const detalhe = obterProjeto(id, usuario)
  if (!detalhe) return undefined
  const { marcos: todos, participantes: _p, historico: _h, ...projeto } = detalhe
  const periodo = periodoDoRelatorio(projeto)
  const dentro = (e: Entrega) => entraNoPeriodo(e, periodo.fim)
  const marcos = todos.map((m) => ({ ...m, entregas: m.entregas.filter(dentro) })).filter((m) => m.entregas.length > 0)
  const doPeriodo = marcos.flatMap((m) => m.entregas)
  const abertas = doPeriodo.filter((e) => e.estado !== 'Aprovada')
  return {
    projeto,
    periodo,
    geradoEm: HOJE_DEMO,
    resumo: {
      entregasAprovadas: doPeriodo.filter((e) => e.estado === 'Aprovada').length,
      totalEntregas: doPeriodo.length,
      evidencias: doPeriodo.reduce((t, e) => t + e.evidencias.length, 0),
      marcosConcluidos: marcos.filter((m) => estadoDoMarco(m.entregas) === 'Concluído').length,
      totalMarcos: marcos.length,
      entregasAtrasadas: doPeriodo.filter((e) => estaAtrasada(e, HOJE_DEMO)).length,
      aprovadasAposPrazo: doPeriodo.filter((e) => e.aprovacao && e.aprovacao.em > e.prazo).length,
    },
    marcos,
    pendencias: { naoAprovadas: abertas.length, semEvidencia: abertas.filter((e) => e.evidencias.length === 0).length },
    proximosPeriodos: todos.flatMap((m) =>
      m.entregas.filter((e) => !dentro(e)).map((e) => ({ id: e.id, marcoOrdem: m.ordem, titulo: e.titulo, prazo: e.prazo })),
    ),
  }
}

export function obterEntrega(id: string, usuario: Pessoa): Entrega | undefined {
  const entrega = estado.entregas.find((e) => e.id === id)
  const projeto = PROJETOS.find((p) => p.id === entrega?.projetoId)
  return entrega && projeto && projetoVisivel(projeto, usuario) ? entrega : undefined
}

export function visaoGeral(usuario: Pessoa): VisaoGeral {
  const projetos = PROJETOS.filter((p) => projetoVisivel(p, usuario))
  const ids = new Set(projetos.map((p) => p.id))
  const entregas = estado.entregas.filter((e) => ids.has(e.projetoId))
  const nomeDe = (e: Entrega) => projetos.find((p) => p.id === e.projetoId)?.nome ?? ''
  const prestacoes = projetos
    .filter((p) => p.status !== 'Concluído')
    .sort((a, b) => a.proximaPrestacaoContas.localeCompare(b.proximaPrestacaoContas))
  const proxima = prestacoes[0]

  return {
    projetosAtivos: projetos.filter((p) => p.status !== 'Concluído' && p.status !== 'Planejado').length,
    aguardandoAprovacao: entregas.filter((e) => e.estado === 'Aguardando aprovação').length,
    atrasadas: entregas.filter((e) => estaAtrasada(e, HOJE_DEMO)).length,
    proximaPrestacao: proxima
      ? {
          projetoId: proxima.id,
          projetoNome: proxima.nome,
          financiador: proxima.financiador,
          data: proxima.proximaPrestacaoContas,
          entregasAprovadas: entregas.filter((e) => e.projetoId === proxima.id && entraNoPeriodo(e, proxima.proximaPrestacaoContas) && e.estado === 'Aprovada').length,
          totalEntregas: entregas.filter((e) => e.projetoId === proxima.id && entraNoPeriodo(e, proxima.proximaPrestacaoContas)).length,
        }
      : null,
    atrasos: entregas
      .filter((e) => estaAtrasada(e, HOJE_DEMO))
      .sort((a, b) => a.prazo.localeCompare(b.prazo))
      .map((entrega) => ({ entrega, projetoNome: nomeDe(entrega) })),
    aguardando: entregas
      .filter((e) => e.estado === 'Aguardando aprovação')
      .sort((a, b) => a.prazo.localeCompare(b.prazo))
      .map((entrega) => ({ entrega, projetoNome: nomeDe(entrega) })),
    proximosPrazos: entregas
      .filter((e) => e.estado !== 'Aprovada' && !estaAtrasada(e, HOJE_DEMO))
      .sort((a, b) => a.prazo.localeCompare(b.prazo))
      .slice(0, 5)
      .map((entrega) => ({ entrega, projetoNome: nomeDe(entrega) })),
    atividade: estado.historico
      .filter((h) => ids.has(h.projetoId))
      .sort((a, b) => b.em.localeCompare(a.em))
      .slice(0, 8),
  }
}

function registrarEvento(entrega: Entrega, texto: string): EventoHistorico {
  const evento: EventoHistorico = {
    id: novoId('h'),
    projetoId: entrega.projetoId,
    entregaId: entrega.id,
    texto,
    em: HOJE_DEMO,
  }
  // O seed está do mais novo para o mais antigo; o ordenar estável mantém o evento novo na frente no mesmo dia.
  estado.historico.unshift(evento)
  return evento
}

/** Entregas abertas em que a pessoa é responsável, das mais urgentes às menos. */
export function minhasEntregas(usuario: Pessoa): EntregaPessoal[] {
  const urgencia = (e: Entrega) => (estaAtrasada(e, HOJE_DEMO) ? 0 : e.estado === 'Devolvida' ? 1 : 2)
  // Para a empresa, "minhas" são as que esperam a decisão dela.
  const ehDaPessoa = (e: Entrega) =>
    usuario.papel === 'RepresentanteEmpresa'
      ? e.estado === 'Aguardando aprovação' && PROJETOS.some((pr) => pr.id === e.projetoId && projetoVisivel(pr, usuario))
      : e.responsavelId === usuario.id && e.estado !== 'Aprovada'
  return estado.entregas
    .filter(ehDaPessoa)
    .sort((a, b) => urgencia(a) - urgencia(b) || a.prazo.localeCompare(b.prazo))
    .map((e) => ({
      id: e.id,
      titulo: e.titulo,
      projetoId: e.projetoId,
      projetoNome: PROJETOS.find((p) => p.id === e.projetoId)?.nome ?? '',
      estado: e.estado,
      prazo: e.prazo,
      motivoDevolucao: e.estado === 'Devolvida' ? (e.devolucao?.motivo ?? null) : null,
    }))
}

export function obterOrganizacao(): Organizacao {
  return {
    membros: PESSOAS.map((p) => ({ ...p, projetos: PROJETOS.filter((pr) => projetoVisivel(pr, p)).length })),
    convites: [...estado.convites].sort((a, b) => b.enviadoEm.localeCompare(a.enviadoEm)),
  }
}

/** Devolve `null` quando o e-mail já é de um membro ou já tem convite pendente. */
export function convidar(dados: NovoConvite): ConviteCriado | null {
  const email = dados.email.trim().toLowerCase()
  const jaExiste = PESSOAS.some((p) => p.email === email) || estado.convites.some((c) => c.email === email)
  if (jaExiste) return null
  const convite: Convite = {
    id: novoId('conv'),
    email,
    papel: dados.papel,
    empresaNome: dados.papel === 'RepresentanteEmpresa' ? EMPRESAS.find((e) => e.id === dados.empresaId)?.nome : undefined,
    enviadoEm: HOJE_DEMO,
    expiraEm: somarDias(HOJE_DEMO, VALIDADE_CONVITE_DIAS),
  }
  estado.convites.push(convite)
  return { ...convite, token: novoToken(convite.id) }
}

/** Link novo para um convite pendente; `null` se ele não existe mais. */
export function gerarLinkDoConvite(conviteId: string): LinkConvite | null {
  const convite = estado.convites.find((c) => c.id === conviteId)
  return convite ? { token: novoToken(convite.id), expiraEm: convite.expiraEm } : null
}

/** Aceite simulado: cria a pessoa e tira o convite da lista. `null` para token desconhecido. */
export function aceitarConvite(token: string, nome: string, cargo: string, senha: string): string | null {
  const conviteId = estado.tokens.get(token)
  const convite = estado.convites.find((c) => c.id === conviteId)
  if (!convite) return null
  const empresa = EMPRESAS.find((e) => e.nome === convite.empresaNome)
  PESSOAS.push({
    id: novoId('pessoa'),
    email: convite.email,
    nome,
    cargo,
    papel: convite.papel,
    organizacao: empresa?.nome ?? PESSOAS[0]?.organizacao ?? '',
    empresaId: empresa?.id,
  })
  estado.senhas.set(convite.email, senha)
  estado.convites = estado.convites.filter((c) => c.id !== convite.id)
  estado.tokens.delete(token)
  return convite.email
}

export function senhaConfere(email: string, senha: string, senhaDemo: string): boolean {
  return senha === (estado.senhas.get(email) ?? senhaDemo)
}

export function comentar(entrega: Entrega, autor: Pessoa, texto: string): Entrega {
  entrega.comentarios.push({ id: novoId('c'), autorId: autor.id, texto, criadoEm: HOJE_DEMO })
  registrarEvento(entrega, `${primeiroNome(autor)} comentou em "${entrega.titulo}"`)
  return entrega
}

/** Devolve `null` quando o marco não é do projeto. Quem recebe a entrega passa a participar. */
export function criarEntrega(projetoId: string, autor: Pessoa, dados: NovaEntrega): Entrega | null {
  const projeto = PROJETOS.find((p) => p.id === projetoId)
  if (!projeto || !MARCOS.some((m) => m.id === dados.marcoId && m.projetoId === projetoId)) return null
  const nova: Entrega = {
    id: novoId('ent'),
    projetoId,
    marcoId: dados.marcoId,
    titulo: dados.titulo.trim(),
    descricao: dados.descricao.trim(),
    responsavelId: dados.responsavelId,
    prazo: dados.prazo,
    estado: 'Planejada',
    evidencias: [],
    comentarios: [],
  }
  estado.entregas.push(nova)
  if (!projeto.participantesIds.includes(dados.responsavelId)) projeto.participantesIds.push(dados.responsavelId)
  registrarEvento(nova, `${primeiroNome(autor)} cadastrou "${nova.titulo}"`)
  return nova
}

export function obterEvidencia(id: string, usuario: Pessoa) {
  for (const entrega of estado.entregas) {
    const evidencia = entrega.evidencias.find((ev) => ev.id === id)
    if (evidencia) return obterEntrega(entrega.id, usuario) ? { entrega, evidencia } : undefined
  }
  return undefined
}

export function criarProjeto(autor: Pessoa, dados: NovoProjeto): Projeto {
  const nomeEmpresa = dados.empresaNome.trim()
  let empresa = EMPRESAS.find((e) => e.nome.toLowerCase() === nomeEmpresa.toLowerCase())
  if (!empresa) {
    empresa = { id: novoId('emp'), nome: nomeEmpresa }
    EMPRESAS.push(empresa)
  }
  const projeto: Projeto = {
    id: novoId('proj'),
    nome: dados.nome.trim(),
    empresaId: empresa.id,
    financiador: dados.modelo,
    status: 'Planejado',
    inicio: dados.inicio,
    fim: dados.fim,
    trlAtual: dados.trlAtual,
    trlMeta: dados.trlMeta,
    proximaPrestacaoContas: dados.proximaPrestacaoContas,
    participantesIds: [autor.id],
  }
  PROJETOS.push(projeto)
  dados.marcos.forEach((m, i) => {
    MARCOS.push({ id: novoId('marco'), projetoId: projeto.id, ordem: i + 1, titulo: m.titulo.trim(), prazo: m.prazo })
  })
  return projeto
}

const primeiroNome = (p: Pessoa) => p.nome.split(' ')[0] ?? p.nome

export function registrarEvidencia(
  entrega: Entrega,
  autor: Pessoa,
  dados: { nomeArquivo: string; tamanhoKb: number; descricao: string },
): Entrega {
  entrega.evidencias.push({
    id: novoId('ev'),
    ...dados,
    enviadaPor: autor.id,
    enviadaEm: HOJE_DEMO,
  })
  entrega.estado = 'Aguardando aprovação'
  entrega.devolucao = undefined
  registrarEvento(entrega, `${primeiroNome(autor)} enviou "${entrega.titulo}" para aprovação`)
  return entrega
}

export function decidirEntrega(
  entrega: Entrega,
  autor: Pessoa,
  decisao: 'aprovar' | 'devolver',
  comentario: string,
): Entrega {
  entrega.estado = decisao === 'aprovar' ? 'Aprovada' : 'Devolvida'
  entrega.aprovacao = decisao === 'aprovar' ? { porId: autor.id, em: HOJE_DEMO } : undefined
  entrega.devolucao = decisao === 'devolver' ? { porId: autor.id, em: HOJE_DEMO, motivo: comentario } : undefined
  if (comentario) {
    entrega.comentarios.push({ id: novoId('c'), autorId: autor.id, texto: comentario, criadoEm: HOJE_DEMO })
  }
  const verbo = decisao === 'aprovar' ? 'aprovou' : 'devolveu'
  registrarEvento(entrega, `${primeiroNome(autor)} ${verbo} "${entrega.titulo}"`)
  return entrega
}

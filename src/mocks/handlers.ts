import { estadoDoMarco } from '@/domain/estados'
import { ACOES_POR_ESTADO } from '@/domain/estados'
import type { AceiteConvite, Financiador, NovaEntrega, NovoConvite, NovoProjeto, StatusProjeto } from '@/domain/tipos'
import { delay, http, HttpResponse } from 'msw'
import {
  aceitarConvite,
  comentar,
  gerarLinkDoConvite,
  senhaConfere,
  convidar,
  criarEntrega,
  obterEvidencia,
  criarProjeto,
  obterOrganizacao,
  decidirEntrega,
  listarProjetos,
  minhasEntregas,
  obterEntrega,
  obterPessoa,
  obterProjeto,
  obterRelatorio,
  registrarEvidencia,
  visaoGeral,
} from './banco'
import { HOJE_DEMO, PESSOAS, SENHA_DEMO } from './dados'
import { pdfDeDemonstracao } from './pdf'

/** Atraso artificial para os estados de carregamento ficarem visíveis. */
const ATRASO_MS = 450

type EstadoSimulado = 'carregando' | 'vazio' | 'erro' | null

/** `?estado=` na URL do app é repassado em cada chamada (ver lib/api.ts). */
async function simular(request: Request): Promise<EstadoSimulado> {
  const estado = new URL(request.url).searchParams.get('estado')
  if (estado === 'carregando') {
    await delay(60_000)
    return 'carregando'
  }
  await delay(ATRASO_MS)
  return estado === 'vazio' || estado === 'erro' ? estado : null
}

const erro500 = () =>
  HttpResponse.json({ mensagem: 'Não foi possível carregar os dados. Tente de novo em instantes.' }, { status: 500 })

const naoAutenticado = () => HttpResponse.json({ mensagem: 'Entre para continuar.' }, { status: 401 })
const naoEncontrado = (mensagem = 'Você não tem acesso a este item ou ele não existe.') =>
  HttpResponse.json({ mensagem }, { status: 404 })
const conflito = (mensagem: string) => HttpResponse.json({ mensagem }, { status: 409 })
const semPermissao = () => HttpResponse.json({ mensagem: 'Seu papel não permite esta ação.' }, { status: 403 })

/**
 * Sessão da API simulada. O servidor de verdade usa cookie HttpOnly; aqui, sem servidor, a
 * identidade fica na memória da aba (sessionStorage), só para o plano B e o desenvolvimento.
 */
const CHAVE_SESSAO = 'rotta.simulada.usuario'
function lerSessao(): string | null {
  try {
    return window.sessionStorage.getItem(CHAVE_SESSAO)
  } catch {
    return null
  }
}
function gravarSessao(id: string | null): void {
  try {
    if (id) window.sessionStorage.setItem(CHAVE_SESSAO, id)
    else window.sessionStorage.removeItem(CHAVE_SESSAO)
  } catch {
    /* sem armazenamento: vale até recarregar */
  }
}
const usuarioDe = (_request: Request) => obterPessoa(lerSessao())
const sessaoDe = (id: string) => ({ usuario: obterPessoa(id), hoje: HOJE_DEMO })

/** Arquivos enviados nesta aba: a API simulada não tem armazenamento. */
const arquivosEnviados = new Map<string, File>()

export const handlers = [
  http.post('/api/sessao', async ({ request }) => {
    await delay(ATRASO_MS)
    const { email, senha } = (await request.json()) as { email: string; senha: string }
    const pessoa = PESSOAS.find((p) => p.email === email.trim().toLowerCase())
    if (!pessoa || !senhaConfere(pessoa.email, senha, SENHA_DEMO)) {
      return HttpResponse.json(
        { mensagem: 'E-mail ou senha incorretos. Confira os dados e tente de novo.' },
        { status: 401 },
      )
    }
    gravarSessao(pessoa.id)
    return HttpResponse.json(sessaoDe(pessoa.id))
  }),

  http.get('/api/sessao', async ({ request }) => {
    const usuario = usuarioDe(request)
    return usuario ? HttpResponse.json(sessaoDe(usuario.id)) : naoAutenticado()
  }),

  http.delete('/api/sessao', async () => {
    gravarSessao(null)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/antiforgery', () => new HttpResponse(null, { status: 204 })),

  http.get('/api/pessoas', async ({ request }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const ids = new Set(listarProjetos(usuario, {}).flatMap((p) => p.participantesIds))
    ids.add(usuario.id)
    if (usuario.papel === 'GestorPMO') PESSOAS.filter((p) => p.organizacao === usuario.organizacao).forEach((p) => ids.add(p.id))
    return HttpResponse.json(PESSOAS.filter((p) => ids.has(p.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
  }),

  http.get('/api/visao-geral', async ({ request }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (usuario.papel !== 'GestorPMO') return semPermissao()
    const dados = visaoGeral(usuario)
    if (simulado === 'vazio') {
      return HttpResponse.json({
        ...dados,
        projetosAtivos: 0,
        aguardandoAprovacao: 0,
        atrasadas: 0,
        proximaPrestacao: null,
        atrasos: [],
        aguardando: [],
        proximosPrazos: [],
        atividade: [],
      })
    }
    return HttpResponse.json(dados)
  }),

  http.get('/api/projetos', async ({ request }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (simulado === 'vazio') return HttpResponse.json([])
    const params = new URL(request.url).searchParams
    return HttpResponse.json(
      listarProjetos(usuario, {
        financiador: (params.get('financiador') as Financiador | null) ?? undefined,
        status: (params.get('status') as StatusProjeto | null) ?? undefined,
      }),
    )
  }),

  http.get('/api/projetos/:id', async ({ request, params }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const projeto = obterProjeto(String(params.id), usuario)
    if (!projeto) return naoEncontrado('Você não tem acesso a este projeto ou ele não existe.')
    if (simulado === 'vazio') {
      return HttpResponse.json({
        ...projeto,
        marcos: projeto.marcos.map((m) => ({ ...m, entregas: [], estado: estadoDoMarco([]) })),
        historico: [],
      })
    }
    return HttpResponse.json(projeto)
  }),

  http.get('/api/projetos/:id/relatorio', async ({ request, params }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const relatorio = obterRelatorio(String(params.id), usuario)
    if (!relatorio) return naoEncontrado('Você não tem acesso a este projeto ou ele não existe.')
    if (simulado === 'vazio') return HttpResponse.json({ ...relatorio, marcos: [], proximosPeriodos: [] })
    return HttpResponse.json(relatorio)
  }),

  http.get('/api/entregas/:id', async ({ request, params }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const entrega = obterEntrega(String(params.id), usuario)
    if (!entrega) return naoEncontrado('Você não tem acesso a esta entrega ou ela não existe.')
    if (simulado === 'vazio') return HttpResponse.json({ ...entrega, evidencias: [], comentarios: [] })
    return HttpResponse.json(entrega)
  }),

  http.post('/api/entregas/:id/evidencias', async ({ request, params }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const entrega = obterEntrega(String(params.id), usuario)
    if (!entrega) return naoEncontrado('Você não tem acesso a esta entrega ou ela não existe.')
    if (usuario.papel !== 'Pesquisador') return semPermissao()
    if (!ACOES_POR_ESTADO[entrega.estado].pesquisadorRegistra) {
      return conflito('Esta entrega já foi enviada para aprovação. Atualize a página para ver o estado atual.')
    }
    const formulario = await request.formData()
    const arquivo = formulario.get('arquivo')
    if (!(arquivo instanceof File)) return HttpResponse.json({ mensagem: 'Selecione um arquivo para enviar.' }, { status: 422 })
    const dados = { nomeArquivo: arquivo.name, tamanhoKb: Math.ceil(arquivo.size / 1024), descricao: String(formulario.get('descricao') ?? '').trim() }
    if (dados.tamanhoKb > 20 * 1024) {
      return HttpResponse.json(
        { mensagem: 'Não foi possível enviar o arquivo. Ele precisa ter até 20 MB.' },
        { status: 413 },
      )
    }
    const atualizada = registrarEvidencia(entrega, usuario, dados)
    const nova = atualizada.evidencias.at(-1)
    if (nova) arquivosEnviados.set(nova.id, arquivo)
    return HttpResponse.json(atualizada, { status: 201 })
  }),

  http.get('/api/minhas-entregas', async ({ request }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (simulado === 'vazio') return HttpResponse.json([])
    return HttpResponse.json(minhasEntregas(usuario))
  }),

  http.get('/api/organizacao', async ({ request }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (usuario.papel !== 'GestorPMO') return semPermissao()
    if (simulado === 'vazio') return HttpResponse.json({ membros: [], convites: [] })
    return HttpResponse.json(obterOrganizacao())
  }),

  http.post('/api/organizacao/convites', async ({ request }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (usuario.papel !== 'GestorPMO') return semPermissao()
    const convite = convidar((await request.json()) as NovoConvite)
    if (!convite) {
      return HttpResponse.json({ mensagem: 'Esse e-mail já é de um membro ou já tem convite pendente.' }, { status: 409 })
    }
    return HttpResponse.json(convite, { status: 201 })
  }),

  http.post('/api/organizacao/convites/:id/link', async ({ request, params }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (usuario.papel !== 'GestorPMO') return semPermissao()
    const link = gerarLinkDoConvite(String(params.id))
    return link ? HttpResponse.json(link) : naoEncontrado('Este convite não existe mais ou já foi usado. Convide a pessoa de novo.')
  }),

  http.post('/api/convites/aceite', async ({ request }) => {
    await delay(ATRASO_MS)
    const { token, nome, cargo, senha } = (await request.json()) as AceiteConvite
    const email = aceitarConvite(token, nome.trim(), cargo.trim(), senha)
    if (!email) return naoEncontrado('Este link de convite não vale mais. Peça um link novo à gestão do projeto.')
    return HttpResponse.json({ email }, { status: 201 })
  }),

  http.post('/api/projetos', async ({ request }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (usuario.papel !== 'GestorPMO') return semPermissao()
    const dados = (await request.json()) as NovoProjeto
    // Gravações não recebem `?estado=` (ver lib/api.ts); aqui a chave é lida da URL do app.
    if (new URLSearchParams(globalThis.location.search).get('estado') === 'erro') {
      return HttpResponse.json({ mensagem: 'Não foi possível criar o projeto. Tente de novo em instantes.' }, { status: 500 })
    }
    return HttpResponse.json(criarProjeto(usuario, dados), { status: 201 })
  }),

  http.get('/api/evidencias/:id/arquivo', async ({ request, params }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const achada = obterEvidencia(String(params.id), usuario)
    if (!achada) return naoEncontrado('Você não tem acesso a este arquivo ou ele não existe.')
    const { entrega, evidencia } = achada
    const enviado = arquivosEnviados.get(evidencia.id)
    if (enviado) {
      return new HttpResponse(enviado, {
        headers: { 'Content-Type': enviado.type || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' },
      })
    }
    const autor = PESSOAS.find((p) => p.id === evidencia.enviadaPor)?.nome ?? ''
    const pdf = pdfDeDemonstracao([
      evidencia.nomeArquivo,
      `Entrega: ${entrega.titulo}`,
      `Enviada por ${autor} em ${evidencia.enviadaEm.split('-').reverse().join('/')}`,
      evidencia.descricao,
      'Documento fictício, gerado só para a demonstração.',
    ])
    return new HttpResponse(pdf, { headers: { 'Content-Type': 'application/pdf' } })
  }),

  http.post('/api/entregas/:id/comentarios', async ({ request, params }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const entrega = obterEntrega(String(params.id), usuario)
    if (!entrega) return naoEncontrado('Você não tem acesso a esta entrega ou ela não existe.')
    const { texto } = (await request.json()) as { texto: string }
    if (!texto.trim()) return HttpResponse.json({ mensagem: 'Escreva o comentário antes de enviar.' }, { status: 422 })
    return HttpResponse.json(comentar(entrega, usuario, texto.trim()), { status: 201 })
  }),

  http.post('/api/projetos/:id/entregas', async ({ request, params }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    if (usuario.papel !== 'GestorPMO') return semPermissao()
    const nova = criarEntrega(String(params.id), usuario, (await request.json()) as NovaEntrega)
    return nova ? HttpResponse.json(nova, { status: 201 }) : naoEncontrado()
  }),

  http.post('/api/entregas/:id/decisao', async ({ request, params }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const entrega = obterEntrega(String(params.id), usuario)
    if (!entrega) return naoEncontrado('Você não tem acesso a esta entrega ou ela não existe.')
    if (usuario.papel !== 'RepresentanteEmpresa') return semPermissao()
    if (!ACOES_POR_ESTADO[entrega.estado].empresaDecide) {
      return conflito('Esta entrega não está mais aguardando aprovação. Atualize a página para ver o estado atual.')
    }
    const { decisao, comentario } = (await request.json()) as { decisao: 'aprovar' | 'devolver'; comentario: string }
    if (decisao === 'devolver' && !comentario.trim()) {
      return HttpResponse.json({ mensagem: 'Escreva o que precisa mudar para devolver a entrega.' }, { status: 422 })
    }
    return HttpResponse.json(decidirEntrega(entrega, usuario, decisao, comentario.trim()))
  }),
]

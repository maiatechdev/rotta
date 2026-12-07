import { estadoDoMarco } from '@/domain/estados'
import { ACOES_POR_ESTADO } from '@/domain/estados'
import type { Financiador, NovaEntrega, NovoConvite, NovoProjeto, StatusProjeto } from '@/domain/tipos'
import { delay, http, HttpResponse } from 'msw'
import {
  comentar,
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
  registrarEvidencia,
  visaoGeral,
} from './banco'
import { PESSOAS, SENHA_DEMO } from './dados'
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
const naoEncontrado = () => HttpResponse.json({ mensagem: 'Não encontramos este item.' }, { status: 404 })
const semPermissao = () => HttpResponse.json({ mensagem: 'Seu papel não permite esta ação.' }, { status: 403 })

const usuarioDe = (request: Request) => obterPessoa(request.headers.get('X-Usuario'))

export const handlers = [
  http.post('/api/sessao', async ({ request }) => {
    await delay(ATRASO_MS)
    const { email, senha } = (await request.json()) as { email: string; senha: string }
    const pessoa = PESSOAS.find((p) => p.email === email.trim().toLowerCase())
    if (!pessoa || senha !== SENHA_DEMO) {
      return HttpResponse.json(
        { mensagem: 'E-mail ou senha incorretos. Confira os dados e tente de novo.' },
        { status: 401 },
      )
    }
    return HttpResponse.json({ id: pessoa.id })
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
    if (!projeto) return naoEncontrado()
    if (simulado === 'vazio') {
      return HttpResponse.json({
        ...projeto,
        marcos: projeto.marcos.map((m) => ({ ...m, entregas: [], estado: estadoDoMarco([]) })),
        historico: [],
      })
    }
    return HttpResponse.json(projeto)
  }),

  http.get('/api/entregas/:id', async ({ request, params }) => {
    const simulado = await simular(request)
    if (simulado === 'erro') return erro500()
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const entrega = obterEntrega(String(params.id), usuario)
    if (!entrega) return naoEncontrado()
    if (simulado === 'vazio') return HttpResponse.json({ ...entrega, evidencias: [], comentarios: [] })
    return HttpResponse.json(entrega)
  }),

  http.post('/api/entregas/:id/evidencias', async ({ request, params }) => {
    await delay(ATRASO_MS)
    const usuario = usuarioDe(request)
    if (!usuario) return naoAutenticado()
    const entrega = obterEntrega(String(params.id), usuario)
    if (!entrega) return naoEncontrado()
    if (usuario.papel !== 'Pesquisador' || !ACOES_POR_ESTADO[entrega.estado].pesquisadorRegistra) return semPermissao()
    const dados = (await request.json()) as { nomeArquivo: string; tamanhoKb: number; descricao: string }
    if (dados.tamanhoKb > 20 * 1024) {
      return HttpResponse.json(
        { mensagem: 'Não foi possível enviar o arquivo. Ele precisa ter até 20 MB.' },
        { status: 413 },
      )
    }
    return HttpResponse.json(registrarEvidencia(entrega, usuario, dados), { status: 201 })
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
    if (!achada) return naoEncontrado()
    const { entrega, evidencia } = achada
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
    if (!entrega) return naoEncontrado()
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
    if (!entrega) return naoEncontrado()
    if (usuario.papel !== 'RepresentanteEmpresa' || !ACOES_POR_ESTADO[entrega.estado].empresaDecide) return semPermissao()
    const { decisao, comentario } = (await request.json()) as { decisao: 'aprovar' | 'devolver'; comentario: string }
    if (decisao === 'devolver' && !comentario.trim()) {
      return HttpResponse.json({ mensagem: 'Escreva o que precisa mudar para devolver a entrega.' }, { status: 422 })
    }
    return HttpResponse.json(decidirEntrega(entrega, usuario, decisao, comentario.trim()))
  }),
]

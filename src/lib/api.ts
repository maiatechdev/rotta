export class ApiError extends Error {
  status: number
  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.status = status
  }
}

const MENSAGEM_PADRAO = 'Algo deu errado. Tente de novo.'
const METODOS_QUE_ALTERAM = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * A sessão vive num cookie HttpOnly que o JavaScript não lê (CLAUDE.md, seção 8). O que o front
 * guarda é só o token antiforgery, que o servidor entrega no cookie legível XSRF-TOKEN e que
 * volta no cabeçalho X-XSRF-TOKEN de toda requisição que altera dados.
 */
function lerCookie(nome: string): string | null {
  const par = document.cookie.split('; ').find((c) => c.startsWith(`${nome}=`))
  return par ? decodeURIComponent(par.slice(nome.length + 1)) : null
}

let tokenEmVoo: Promise<void> | null = null
let tokenVencido = true

/** O token muda com a identidade: depois de entrar ou sair, o próximo envio busca outro. */
export function renovarTokenNaProximaAlteracao(): void {
  tokenVencido = true
}

async function tokenAntiforgery(): Promise<string> {
  if (tokenVencido || !lerCookie('XSRF-TOKEN')) {
    tokenEmVoo ??= fetch('/api/antiforgery', { credentials: 'include' })
      .then(() => {
        tokenVencido = false
      })
      .finally(() => {
        tokenEmVoo = null
      })
    await tokenEmVoo
  }
  return lerCookie('XSRF-TOKEN') ?? ''
}

/** Quem trata o 401 (a sessão: leva para Entrar e guarda a rota de volta). */
let aoPerderSessao: (() => void) | null = null
export function definirAoPerderSessao(acao: (() => void) | null): void {
  aoPerderSessao = acao
}

/** Chave de desenvolvedor: `?estado=carregando|vazio|erro` na URL do app vale para as leituras da API simulada. */
function estadoSimulado(): string | null {
  return import.meta.env.VITE_API_SIMULADA === 'true' ? new URLSearchParams(window.location.search).get('estado') : null
}

interface Opcoes {
  method?: string
  corpo?: unknown
  /** O 401 desta chamada é resposta esperada (login errado, sessão ausente), não sessão perdida. */
  silenciar401?: boolean
}

async function enviar(caminho: string, opcoes: Opcoes, tentativa = 1): Promise<Response> {
  const metodo = opcoes.method ?? 'GET'
  const url = new URL(caminho, window.location.origin)
  const estado = estadoSimulado()
  if (estado && metodo === 'GET') url.searchParams.set('estado', estado)

  const headers = new Headers()
  let body: BodyInit | undefined
  if (opcoes.corpo instanceof FormData) body = opcoes.corpo // o navegador define o multipart
  else if (opcoes.corpo !== undefined) {
    body = JSON.stringify(opcoes.corpo)
    headers.set('Content-Type', 'application/json')
  }
  if (METODOS_QUE_ALTERAM.has(metodo)) headers.set('X-XSRF-TOKEN', await tokenAntiforgery())

  const resposta = await fetch(url, { method: metodo, headers, body, credentials: 'include' })

  // 400 do antiforgery: nada mudou no servidor. Um token novo e mais uma tentativa resolvem
  // o caso comum (o token venceu com a troca de sessão em outra aba).
  if (resposta.status === 400 && METODOS_QUE_ALTERAM.has(metodo) && tentativa === 1) {
    const corpo = (await resposta.clone().json().catch(() => null)) as { mensagem?: string } | null
    if (corpo?.mensagem?.startsWith('Sua sessão expirou')) {
      renovarTokenNaProximaAlteracao()
      return enviar(caminho, opcoes, 2)
    }
  }
  return resposta
}

async function erroDe(resposta: Response, opcoes: Opcoes): Promise<ApiError> {
  const corpo = (await resposta.json().catch(() => null)) as { mensagem?: string } | null
  if (resposta.status === 401 && !opcoes.silenciar401) aoPerderSessao?.()
  return new ApiError(resposta.status, corpo?.mensagem ?? MENSAGEM_PADRAO)
}

async function requisitar<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const resposta = await enviar(caminho, opcoes)
  if (!resposta.ok) throw await erroDe(resposta, opcoes)
  if (resposta.status === 204) return undefined as T
  return (await resposta.json()) as T
}

async function requisitarArquivo(caminho: string): Promise<Blob> {
  const resposta = await enviar(caminho, {})
  if (!resposta.ok) {
    const erro = await erroDe(resposta, {})
    throw new ApiError(erro.status, erro.status === 500 ? 'Não foi possível abrir o arquivo. Tente de novo.' : erro.message)
  }
  return resposta.blob()
}

/**
 * Envio de formulário com arquivo (multipart), com o progresso real do upload. O fetch não
 * informa progresso de envio; o XMLHttpRequest sim. As regras são as mesmas das outras chamadas:
 * cookie da sessão, X-XSRF-TOKEN, 401 encerra a sessão e o 400 do antiforgery tenta mais uma vez.
 */
async function enviarFormulario<T>(caminho: string, formulario: FormData, aoProgresso?: (fracao: number) => void, tentativa = 1): Promise<T> {
  const token = await tokenAntiforgery()
  const { status, texto } = await new Promise<{ status: number; texto: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', new URL(caminho, window.location.origin))
    xhr.withCredentials = true
    xhr.setRequestHeader('X-XSRF-TOKEN', token)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) aoProgresso?.(e.loaded / e.total)
    }
    xhr.onload = () => resolve({ status: xhr.status, texto: xhr.responseText })
    xhr.onerror = () => reject(new ApiError(0, 'Não foi possível enviar o arquivo. Confira a conexão e tente de novo.'))
    xhr.send(formulario)
  })
  const corpo = (() => {
    try {
      return JSON.parse(texto) as unknown
    } catch {
      return null
    }
  })()
  if (status >= 200 && status < 300) return corpo as T
  const mensagem = (corpo as { mensagem?: string } | null)?.mensagem
  if (status === 400 && tentativa === 1 && mensagem?.startsWith('Sua sessão expirou')) {
    renovarTokenNaProximaAlteracao()
    return enviarFormulario<T>(caminho, formulario, aoProgresso, 2)
  }
  if (status === 401) aoPerderSessao?.()
  throw new ApiError(status, mensagem ?? MENSAGEM_PADRAO)
}

export const api = {
  enviarFormulario,
  arquivo: requisitarArquivo,
  get: <T>(caminho: string, opcoes: Pick<Opcoes, 'silenciar401'> = {}) => requisitar<T>(caminho, opcoes),
  post: <T>(caminho: string, corpo: unknown, opcoes: Pick<Opcoes, 'silenciar401'> = {}) =>
    requisitar<T>(caminho, { method: 'POST', corpo, ...opcoes }),
  delete: <T = void>(caminho: string) => requisitar<T>(caminho, { method: 'DELETE' }),
}

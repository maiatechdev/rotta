export class ApiError extends Error {
  status: number
  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.status = status
  }
}

let usuarioAtualId: string | null = null

/** Chamado pela sessão. No MVP isto vira o token de autenticação. */
export function definirUsuarioDaApi(id: string | null): void {
  usuarioAtualId = id
}

/** Chave de desenvolvedor: `?estado=carregando|vazio|erro` na URL do app vale para todas as chamadas. */
function estadoSimulado(): string | null {
  return new URLSearchParams(window.location.search).get('estado')
}

async function requisitar<T>(caminho: string, init?: RequestInit): Promise<T> {
  const url = new URL(caminho, window.location.origin)
  const estado = estadoSimulado()
  if (estado && init?.method === undefined) url.searchParams.set('estado', estado)

  const headers = new Headers(init?.headers)
  if (usuarioAtualId) headers.set('X-Usuario', usuarioAtualId)
  if (init?.body) headers.set('Content-Type', 'application/json')

  const resposta = await fetch(url, { ...init, headers })
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => null)) as { mensagem?: string } | null
    throw new ApiError(resposta.status, corpo?.mensagem ?? 'Algo deu errado. Tente de novo.')
  }
  return (await resposta.json()) as T
}

async function requisitarArquivo(caminho: string): Promise<Blob> {
  const headers = new Headers()
  if (usuarioAtualId) headers.set('X-Usuario', usuarioAtualId)
  const resposta = await fetch(new URL(caminho, window.location.origin), { headers })
  if (!resposta.ok) throw new ApiError(resposta.status, 'Não foi possível abrir o arquivo.')
  return resposta.blob()
}

export const api = {
  arquivo: requisitarArquivo,
  get: <T>(caminho: string) => requisitar<T>(caminho),
  post: <T>(caminho: string, corpo: unknown) =>
    requisitar<T>(caminho, { method: 'POST', body: JSON.stringify(corpo) }),
}

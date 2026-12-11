import { api } from '@/lib/api'

/** O arquivo sai só pelo endpoint autorizado da API, nunca por URL pública (CLAUDE.md, seção 8). */
export function obterArquivo(evidenciaId: string): Promise<Blob> {
  return api.arquivo(`/api/evidencias/${evidenciaId}/arquivo`)
}

export function baixar(arquivo: Blob, nome: string): void {
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

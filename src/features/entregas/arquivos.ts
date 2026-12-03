import { api } from '@/lib/api'

/**
 * Arquivos enviados nesta sessão do navegador. O protótipo não tem armazenamento: o que a
 * pessoa envia fica em memória, e as evidências de exemplo vêm de um PDF gerado pela API falsa.
 */
const enviados = new Map<string, Blob>()

export function guardarArquivo(evidenciaId: string, arquivo: Blob): void {
  enviados.set(evidenciaId, arquivo)
}

export async function obterArquivo(evidenciaId: string): Promise<Blob> {
  return enviados.get(evidenciaId) ?? api.arquivo(`/api/evidencias/${evidenciaId}/arquivo`)
}

export function baixar(arquivo: Blob, nome: string): void {
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

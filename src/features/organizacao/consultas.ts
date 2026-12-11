import type { ConviteCriado, LinkConvite, NovoConvite, Organizacao } from '@/domain/tipos'
import { api } from '@/lib/api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function useOrganizacao() {
  return useQuery({ queryKey: ['organizacao'], queryFn: () => api.get<Organizacao>('/api/organizacao') })
}

export function useConvidar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dados: NovoConvite) => api.post<ConviteCriado>('/api/organizacao/convites', dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['organizacao'] }),
  })
}

/** Gera um link novo para um convite pendente. O link anterior deixa de valer. */
export function useGerarLink() {
  return useMutation({
    mutationFn: (conviteId: string) => api.post<LinkConvite>(`/api/organizacao/convites/${encodeURIComponent(conviteId)}/link`, {}),
  })
}

/**
 * Link que a gestora repassa à pessoa convidada. O token vai no fragmento (#), que o navegador
 * não envia a servidor nenhum: não aparece em log de acesso nem no cabeçalho Referer.
 */
export function linkDoConvite(token: string): string {
  return `${window.location.origin}/convite#${token}`
}

/** Copia para a área de transferência; devolve `false` se o navegador não deixar. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

import type { Convite, NovoConvite, Organizacao } from '@/domain/tipos'
import { api } from '@/lib/api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function useOrganizacao() {
  return useQuery({ queryKey: ['organizacao'], queryFn: () => api.get<Organizacao>('/api/organizacao') })
}

export function useConvidar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dados: NovoConvite) => api.post<Convite>('/api/organizacao/convites', dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['organizacao'] }),
  })
}

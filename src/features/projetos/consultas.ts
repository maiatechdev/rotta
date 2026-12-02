import type { Entrega, Financiador, ProjetoDetalhe, ProjetoResumo, StatusProjeto, VisaoGeral } from '@/domain/tipos'
import { api } from '@/lib/api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function useVisaoGeral() {
  return useQuery({ queryKey: ['visao-geral'], queryFn: () => api.get<VisaoGeral>('/api/visao-geral') })
}

export function useProjetos(filtros: { financiador?: Financiador; status?: StatusProjeto } = {}) {
  const busca = new URLSearchParams()
  if (filtros.financiador) busca.set('financiador', filtros.financiador)
  if (filtros.status) busca.set('status', filtros.status)
  const texto = busca.toString()
  return useQuery({
    queryKey: ['projetos', filtros],
    queryFn: () => api.get<ProjetoResumo[]>(`/api/projetos${texto ? `?${texto}` : ''}`),
  })
}

export function useProjeto(id: string) {
  return useQuery({ queryKey: ['projeto', id], queryFn: () => api.get<ProjetoDetalhe>(`/api/projetos/${id}`) })
}

export function useEntrega(id: string) {
  return useQuery({ queryKey: ['entrega', id], queryFn: () => api.get<Entrega>(`/api/entregas/${id}`) })
}

/** Depois de uma ação sobre a entrega, tudo que depende dela precisa recarregar. */
function useInvalidarEntrega() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['entrega'] }),
      queryClient.invalidateQueries({ queryKey: ['projeto'] }),
      queryClient.invalidateQueries({ queryKey: ['projetos'] }),
      queryClient.invalidateQueries({ queryKey: ['visao-geral'] }),
    ])
}

export function useRegistrarEvidencia(entregaId: string) {
  const invalidar = useInvalidarEntrega()
  return useMutation({
    mutationFn: (dados: { nomeArquivo: string; tamanhoKb: number; descricao: string }) =>
      api.post<Entrega>(`/api/entregas/${entregaId}/evidencias`, dados),
    onSuccess: invalidar,
  })
}

export function useDecidirEntrega(entregaId: string) {
  const invalidar = useInvalidarEntrega()
  return useMutation({
    mutationFn: (dados: { decisao: 'aprovar' | 'devolver'; comentario: string }) =>
      api.post<Entrega>(`/api/entregas/${entregaId}/decisao`, dados),
    onSuccess: invalidar,
  })
}

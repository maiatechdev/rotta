import type { Entrega, EntregaPessoal, Financiador, NovaEntrega, NovoProjeto, Projeto, ProjetoDetalhe, ProjetoResumo, Relatorio, StatusProjeto, VisaoGeral } from '@/domain/tipos'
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

export function useCriarProjeto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dados: NovoProjeto) => api.post<Projeto>('/api/projetos', dados),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projetos'] }),
        queryClient.invalidateQueries({ queryKey: ['visao-geral'] }),
      ]),
  })
}

export function useMinhasEntregas(ativo: boolean) {
  return useQuery({
    queryKey: ['minhas-entregas'],
    queryFn: () => api.get<EntregaPessoal[]>('/api/minhas-entregas'),
    enabled: ativo,
  })
}

export function useProjeto(id: string) {
  return useQuery({ queryKey: ['projeto', id], queryFn: () => api.get<ProjetoDetalhe>(`/api/projetos/${id}`) })
}

/** Relatório do período (#62). A chave começa com 'projeto': recarrega junto quando uma entrega muda. */
export function useRelatorio(id: string) {
  return useQuery({ queryKey: ['projeto', id, 'relatorio'], queryFn: () => api.get<Relatorio>(`/api/projetos/${id}/relatorio`) })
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
      queryClient.invalidateQueries({ queryKey: ['minhas-entregas'] }),
    ])
}

export function useRegistrarEvidencia(entregaId: string) {
  const invalidar = useInvalidarEntrega()
  return useMutation({
    mutationFn: ({ arquivo, descricao, aoProgresso }: { arquivo: File; descricao: string; aoProgresso?: (fracao: number) => void }) => {
      const formulario = new FormData()
      formulario.append('arquivo', arquivo)
      formulario.append('descricao', descricao)
      return api.enviarFormulario<Entrega>(`/api/entregas/${entregaId}/evidencias`, formulario, aoProgresso)
    },
    onSuccess: invalidar,
  })
}

/**
 * `aoDecidir` fica no hook, e não em `mutate(..., { onSuccess })`, de propósito: ao recarregar,
 * a tela troca o formulário pelo texto "Você já aprovou" e desmonta o componente. O callback
 * de `mutate` é descartado nesse caso; o do hook não.
 */
export function useDecidirEntrega(entregaId: string, aoDecidir?: (decisao: 'aprovar' | 'devolver') => void) {
  const invalidar = useInvalidarEntrega()
  return useMutation({
    mutationFn: (dados: { decisao: 'aprovar' | 'devolver'; comentario: string }) =>
      api.post<Entrega>(`/api/entregas/${entregaId}/decisao`, dados),
    onSuccess: async (_entrega, dados) => {
      // Primeiro atualiza os dados, para o aviso já nascer com a contagem de entregas correta.
      await invalidar()
      aoDecidir?.(dados.decisao)
    },
  })
}

export function useComentar(entregaId: string) {
  const invalidar = useInvalidarEntrega()
  return useMutation({
    mutationFn: (texto: string) => api.post<Entrega>(`/api/entregas/${entregaId}/comentarios`, { texto }),
    onSuccess: invalidar,
  })
}

export function useCriarEntrega(projetoId: string) {
  const invalidar = useInvalidarEntrega()
  return useMutation({
    mutationFn: (dados: NovaEntrega) => api.post<Entrega>(`/api/projetos/${projetoId}/entregas`, dados),
    onSuccess: invalidar,
  })
}

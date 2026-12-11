import type { Pessoa } from '@/domain/tipos'
import { api } from '@/lib/api'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'

/**
 * Nomes das pessoas. A API manda só ids nas entregas, evidências e comentários; os nomes vêm de
 * GET /api/pessoas, que lista quem a pessoa logada pode ver. Enquanto a lista não chega, ou se o
 * id não está nela, o texto fica neutro ("Alguém"), nunca o id cru.
 */
export function usePessoas() {
  return useQuery({
    queryKey: ['pessoas'],
    queryFn: () => api.get<Pessoa[]>('/api/pessoas'),
    staleTime: 5 * 60_000,
  })
}

export interface Nomes {
  nomeDe: (id: string) => string
  primeiroNome: (id: string) => string
}

const SEM_NOME = 'Alguém'

export function useNomes(): Nomes {
  const { data } = usePessoas()
  const porId = useMemo(() => new Map((data ?? []).map((p) => [p.id, p.nome])), [data])
  const nomeDe = useCallback((id: string) => porId.get(id) ?? SEM_NOME, [porId])
  const primeiroNome = useCallback((id: string) => nomeDe(id).split(' ')[0] ?? SEM_NOME, [nomeDe])
  return useMemo(() => ({ nomeDe, primeiroNome }), [nomeDe, primeiroNome])
}

/** Iniciais para o avatar: primeira letra do primeiro e do segundo nome. */
export function iniciais(nome: string): string {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
}

/**
 * Empresas parceiras que a pessoa logada conhece, tiradas dos representantes em GET /api/pessoas.
 * Serve às sugestões do novo projeto e ao convite; a lista completa de empresas chega com a #61.
 */
export function useEmpresas(): Array<{ id: string; nome: string }> {
  const { data } = usePessoas()
  return useMemo(() => {
    const porId = new Map<string, string>()
    for (const p of data ?? []) if (p.papel === 'RepresentanteEmpresa' && p.empresaId) porId.set(p.empresaId, p.organizacao)
    return [...porId].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [data])
}

/** Pesquisadores que a pessoa logada pode ver (para a gestão, o instituto todo). */
export function usePesquisadores(): Pessoa[] {
  const { data } = usePessoas()
  return useMemo(() => (data ?? []).filter((p) => p.papel === 'Pesquisador'), [data])
}

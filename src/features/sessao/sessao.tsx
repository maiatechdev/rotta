import type { Papel, Pessoa } from '@/domain/tipos'
import { definirUsuarioDaApi } from '@/lib/api'
import { PESSOAS } from '@/mocks/dados'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

const CHAVE = 'rotta.usuario'

function lerSalvo(): Pessoa | null {
  try {
    const id = window.localStorage.getItem(CHAVE)
    return PESSOAS.find((p) => p.id === id) ?? null
  } catch {
    return null
  }
}

interface Sessao {
  usuario: Pessoa | null
  entrar: (id: string) => void
  sair: () => void
}

const SessaoContext = createContext<Sessao | null>(null)

export function SessaoProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [usuario, setUsuario] = useState<Pessoa | null>(() => {
    const salvo = lerSalvo()
    definirUsuarioDaApi(salvo?.id ?? null)
    return salvo
  })

  const trocar = useCallback(
    (proximo: Pessoa | null) => {
      definirUsuarioDaApi(proximo?.id ?? null)
      try {
        if (proximo) window.localStorage.setItem(CHAVE, proximo.id)
        else window.localStorage.removeItem(CHAVE)
      } catch {
        /* sem armazenamento: a sessão vale só até recarregar */
      }
      setUsuario(proximo)
      // Cada papel enxerga dados diferentes: cancela o que está em voo e descarta o cache da troca
      // anterior (um pedido feito para o papel antigo não pode responder ao novo).
      void queryClient.resetQueries()
    },
    [queryClient],
  )

  const valor = useMemo<Sessao>(
    () => ({
      usuario,
      entrar: (id) => trocar(PESSOAS.find((p) => p.id === id) ?? null),
      sair: () => trocar(null),
    }),
    [usuario, trocar],
  )

  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>
}

export function useSessao(): Sessao {
  const contexto = useContext(SessaoContext)
  if (!contexto) throw new Error('useSessao precisa estar dentro de SessaoProvider')
  return contexto
}

export function paginaInicialDo(papel: Papel): string {
  return papel === 'GestorPMO' ? '/visao-geral' : '/projetos'
}

/** Guarda de rota: exige login. */
export function ExigeLogin() {
  const { usuario } = useSessao()
  const local = useLocation()
  if (!usuario) return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />
  return <Outlet />
}

/** Guarda de rota por papel. Quem não pode vai para a própria página inicial. */
export function ExigePapel({ papeis }: { papeis: Papel[] }) {
  const { usuario } = useSessao()
  if (!usuario) return <Navigate to="/entrar" replace />
  if (!papeis.includes(usuario.papel)) return <Navigate to={paginaInicialDo(usuario.papel)} replace />
  return <Outlet />
}

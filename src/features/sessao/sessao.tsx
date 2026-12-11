import { Carregando } from '@/components/EstadoTela'
import type { DataISO, Papel, Pessoa, Sessao as SessaoApi } from '@/domain/tipos'
import { api, ApiError, definirAoPerderSessao, renovarTokenNaProximaAlteracao } from '@/lib/api'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

/**
 * A sessão é do servidor: cookie HttpOnly, lido por GET /api/sessao. O navegador não guarda
 * quem está logado; ao recarregar, pergunta de novo (CLAUDE.md, seção 9).
 */
interface Sessao {
  /** `undefined` enquanto a primeira consulta não volta; `null` sem sessão. */
  usuario: Pessoa | null | undefined
  /** "Hoje" do servidor, para prazos relativos. Data local enquanto não há sessão. */
  hoje: DataISO
  /** A pessoa clicou em Sair: a próxima entrada começa na página inicial, não na rota anterior. */
  saiuPorConta: boolean
  entrar: (email: string, senha: string) => Promise<Pessoa>
  sair: () => Promise<void>
}

const SessaoContext = createContext<Sessao | null>(null)

function hojeLocal(): DataISO {
  const agora = new Date()
  const doisDigitos = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [estado, setEstado] = useState<{ usuario: Pessoa | null | undefined; hoje: DataISO; saiuPorConta: boolean }>({
    usuario: undefined,
    hoje: hojeLocal(),
    saiuPorConta: false,
  })

  // Cada pessoa enxerga dados diferentes: nada do cache da sessão anterior pode aparecer
  // para a próxima, nem um pedido em voo feito com a identidade antiga.
  const aplicar = useCallback(
    (sessao: SessaoApi) => {
      setEstado({ usuario: sessao.usuario, hoje: sessao.hoje, saiuPorConta: false })
      void queryClient.resetQueries()
    },
    [queryClient],
  )

  // Sem sessão, as telas saem de cena: só descarta o cache, sem recarregar nada (recarregar
  // agora daria outro 401).
  const encerrar = useCallback(
    (saiuPorConta: boolean) => {
      renovarTokenNaProximaAlteracao()
      void queryClient.cancelQueries()
      queryClient.removeQueries()
      // Um 401 que chega depois de a sessão já ter acabado (pedido que estava em voo na hora de
      // Sair) não muda nada: quem saiu por conta continua tendo saído por conta.
      setEstado((anterior) => (anterior.usuario === null ? anterior : { ...anterior, usuario: null, saiuPorConta }))
    },
    [queryClient],
  )

  useEffect(() => {
    let ativo = true
    api
      .get<SessaoApi>('/api/sessao', { silenciar401: true })
      .then((sessao) => ativo && setEstado({ usuario: sessao.usuario, hoje: sessao.hoje, saiuPorConta: false }))
      .catch(() => ativo && setEstado((anterior) => ({ ...anterior, usuario: null })))
    return () => {
      ativo = false
    }
  }, [])

  // Qualquer 401 depois do login quer dizer que a sessão acabou (expirou ou saiu em outra aba).
  useEffect(() => {
    definirAoPerderSessao(() => encerrar(false))
    return () => definirAoPerderSessao(null)
  }, [encerrar])

  const entrar = useCallback(
    async (email: string, senha: string) => {
      const sessao = await api.post<SessaoApi>('/api/sessao', { email, senha }, { silenciar401: true })
      renovarTokenNaProximaAlteracao()
      aplicar(sessao)
      return sessao.usuario
    },
    [aplicar],
  )

  const sair = useCallback(async () => {
    try {
      await api.delete('/api/sessao')
    } catch (erro) {
      // Sem sessão no servidor já é o resultado esperado; outro erro também não prende ninguém aqui.
      if (!(erro instanceof ApiError)) throw erro
    } finally {
      encerrar(true)
    }
  }, [encerrar])

  const valor = useMemo<Sessao>(
    () => ({ usuario: estado.usuario, hoje: estado.hoje, saiuPorConta: estado.saiuPorConta, entrar, sair }),
    [estado, entrar, sair],
  )

  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>
}

export function useSessao(): Sessao {
  const contexto = useContext(SessaoContext)
  if (!contexto) throw new Error('useSessao precisa estar dentro de SessaoProvider')
  return contexto
}

/** "Hoje" do servidor, para "vence em 6 dias" e "atrasada". Substitui o HOJE_DEMO do protótipo. */
export function useHoje(): DataISO {
  return useSessao().hoje
}

export function paginaInicialDo(papel: Papel): string {
  return papel === 'GestorPMO' ? '/visao-geral' : '/projetos'
}

/**
 * Guarda de rota: exige sessão. Sem ela (link aberto sem login, sessão expirada), vai para Entrar
 * e guarda a rota de volta. Quem clicou em Sair não deixa rota: a próxima pessoa a entrar começa
 * na própria página inicial, não na página de quem saiu.
 */
export function ExigeLogin() {
  const { usuario, saiuPorConta } = useSessao()
  const local = useLocation()
  if (usuario === undefined) return <Carregando />
  if (!usuario) return <Navigate to="/entrar" replace state={saiuPorConta ? undefined : { de: local.pathname + local.search }} />
  return <Outlet />
}

/**
 * Guarda de rota por papel. Quem não pode vai para a própria página inicial. É conforto de
 * navegação: quem decide é o servidor, que responde 403 ou 404 de qualquer forma.
 */
export function ExigePapel({ papeis }: { papeis: Papel[] }) {
  const { usuario } = useSessao()
  if (usuario === undefined) return <Carregando />
  if (!usuario) return <Navigate to="/entrar" replace />
  if (!papeis.includes(usuario.papel)) return <Navigate to={paginaInicialDo(usuario.papel)} replace />
  return <Outlet />
}

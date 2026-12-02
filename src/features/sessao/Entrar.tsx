import { Botao } from '@/components/Botao'
import { PESSOAS } from '@/mocks/dados'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { paginaInicialDo, useSessao } from './sessao'

/** Versão provisória da T1: só os atalhos da demonstração. A tela completa vem na issue #1. */
export function Entrar() {
  const { usuario, entrar } = useSessao()
  const navegar = useNavigate()
  const local = useLocation()
  const destino = (local.state as { de?: string } | null)?.de

  if (usuario) return <Navigate to={destino ?? paginaInicialDo(usuario.papel)} replace />

  const atalhos = ['marina', 'rafael', 'carlos'].map((id) => PESSOAS.find((p) => p.id === id)!)

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-[28px] leading-9">Entrar</h1>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {atalhos.map((pessoa) => (
          <li key={pessoa.id}>
            <Botao
              className="w-full justify-start"
              onClick={() => {
                entrar(pessoa.id)
                navegar(destino ?? paginaInicialDo(pessoa.papel), { replace: true })
              }}
            >
              Entrar como {pessoa.nome.split(' ')[0]}
            </Botao>
          </li>
        ))}
      </ul>
    </main>
  )
}

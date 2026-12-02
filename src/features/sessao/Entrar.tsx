import logoNegativo from '@/assets/brand/rotta-logo-negativo.webp'
import { Botao } from '@/components/Botao'
import { Campo } from '@/components/Campo'
import { ApiError, api } from '@/lib/api'
import { PESSOAS } from '@/mocks/dados'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { paginaInicialDo, useSessao } from './sessao'

const esquema = z.object({
  email: z.string().min(1, 'Informe o e-mail.').pipe(z.email('Informe um e-mail válido, como nome@empresa.com.br.')),
  senha: z.string().min(1, 'Informe a senha.'),
})
type Dados = z.infer<typeof esquema>

const ATALHOS = ['marina', 'rafael', 'carlos'].map((id) => PESSOAS.find((p) => p.id === id)!)

/** Chevrons da marca em escala de cartaz: entram em sequência uma vez, com um único laranja. */
function Chevrons() {
  const base = 'motion-safe:animate-[entra_700ms_cubic-bezier(0.16,1,0.3,1)_both]'
  return (
    <svg aria-hidden viewBox="0 0 240 96" className="h-auto w-full max-w-[400px]" fill="none" strokeWidth="8" strokeLinecap="square">
      <path className={base} style={{ animationDelay: '0ms' }} d="M16 16 L48 48 L16 80" stroke="var(--on-azul-principal)" strokeOpacity="0.35" />
      <path className={base} style={{ animationDelay: '120ms' }} d="M72 16 L104 48 L72 80" stroke="var(--on-azul-principal)" strokeOpacity="0.55" />
      <path className={base} style={{ animationDelay: '240ms' }} d="M128 16 L160 48 L128 80" stroke="var(--on-azul-principal)" strokeOpacity="0.8" />
      <path className={base} style={{ animationDelay: '360ms' }} d="M184 16 L216 48 L184 80" stroke="var(--acento)" />
    </svg>
  )
}

export function Entrar() {
  const { usuario, entrar } = useSessao()
  const navegar = useNavigate()
  const local = useLocation()
  const destino = (local.state as { de?: string } | null)?.de

  const { register, handleSubmit, formState } = useForm<Dados>({ resolver: zodResolver(esquema) })

  const login = useMutation({
    mutationFn: (dados: Dados) => api.post<{ id: string }>('/api/sessao', dados),
    onSuccess: ({ id }) => {
      entrar(id)
      const pessoa = PESSOAS.find((p) => p.id === id)
      navegar(destino ?? (pessoa ? paginaInicialDo(pessoa.papel) : '/'), { replace: true })
    },
  })

  if (usuario) return <Navigate to={destino ?? paginaInicialDo(usuario.papel)} replace />

  return (
    <div className="grid min-h-screen grid-cols-[minmax(280px,5fr)_7fr] max-md:grid-cols-1">
      <aside aria-label="Rotta" className="flex flex-col justify-between gap-12 bg-azul-principal p-10 text-on-azul-principal max-md:hidden">
        <img src={logoNegativo} alt="Rotta" className="h-14 w-auto self-start mix-blend-lighten" />
        <div className="flex flex-col gap-6">
          <Chevrons />
          <p className="m-0 max-w-sm text-[34px] font-bold leading-[42px]">PD&I no rumo, do contrato à prestação de contas.</p>
        </div>
      </aside>

      <main className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <form
            onSubmit={handleSubmit((dados) => login.mutate(dados))}
            noValidate
            aria-label="Entrar na Rotta"
            className="flex flex-col gap-4"
          >
            <h1 className="text-[28px] leading-9">Entrar</h1>
            <Campo
              rotulo="E-mail"
              type="email"
              autoComplete="username"
              placeholder="nome@empresa.com.br"
              erro={formState.errors.email?.message}
              {...register('email')}
            />
            <Campo
              rotulo="Senha"
              type="password"
              autoComplete="current-password"
              erro={formState.errors.senha?.message}
              {...register('senha')}
            />
            {login.isError && (
              <p role="alert" className="text-[13px] text-atrasado">
                {login.error instanceof ApiError ? login.error.message : 'Não foi possível entrar. Tente de novo.'}
              </p>
            )}
            <Botao type="submit" variante="primario" disabled={login.isPending}>
              {login.isPending ? 'Entrando' : 'Entrar'}
            </Botao>
          </form>

          <section aria-labelledby="atalhos" className="flex flex-col gap-2 border-t border-line pt-6">
            <h2 id="atalhos" className="text-[13px] font-semibold text-muted">
              Atalhos da demonstração
            </h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {ATALHOS.map((pessoa) => (
                <li key={pessoa.id}>
                  <Botao
                    className="w-full justify-between"
                    onClick={() => {
                      entrar(pessoa.id)
                      navegar(destino ?? paginaInicialDo(pessoa.papel), { replace: true })
                    }}
                  >
                    <span>Entrar como {pessoa.nome.split(' ')[0]}</span>
                    <span className="text-[13px] font-normal text-muted">{pessoa.cargo}</span>
                  </Botao>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  )
}

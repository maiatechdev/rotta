import { TituloPagina } from '@/components/TituloPagina'
import { Botao } from '@/components/Botao'
import { Campo } from '@/components/Campo'
import { Divisoria } from '@/components/Divisoria'
import { MensagemErro } from '@/components/MensagemErro'
import { PainelMarca } from '@/components/PainelMarca'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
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
      <PainelMarca />

      <main className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <form
            onSubmit={handleSubmit((dados) => login.mutate(dados))}
            noValidate
            aria-label="Entrar na Rotta"
            className="flex flex-col gap-4"
          >
            <TituloPagina>Entrar</TituloPagina>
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
              <MensagemErro anunciar>{login.error instanceof ApiError ? login.error.message : 'Não foi possível entrar. Tente de novo.'}</MensagemErro>
            )}
            <Botao type="submit" variante="primario" disabled={login.isPending}>
              {login.isPending ? 'Entrando' : 'Entrar'}
            </Botao>
          </form>

          <Divisoria />
          <section aria-labelledby="atalhos" className="flex flex-col gap-2">
            <TituloSecao id="atalhos" tamanho="rotulo">
              Atalhos da demonstração
            </TituloSecao>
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
                    <TextoSecundario as="span" tamanho="pequeno">
                      {pessoa.cargo}
                    </TextoSecundario>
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

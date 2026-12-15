import { TituloPagina } from '@/components/TituloPagina'
import { Aviso } from '@/components/Aviso'
import { Botao } from '@/components/Botao'
import { Carregando } from '@/components/EstadoTela'
import { BotaoAtalho } from '@/components/BotaoAtalho'
import { Campo } from '@/components/Campo'
import { Divisoria } from '@/components/Divisoria'
import { MensagemErro } from '@/components/MensagemErro'
import { PainelMarca } from '@/components/PainelMarca'
import { TituloSecao } from '@/components/TituloSecao'
import { ApiError } from '@/lib/api'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { MODO_DEMO, PERSONAS_DEMO, SENHA_DEMO } from './demo'
import { paginaInicialDo, useSessao } from './sessao'
import { useTituloAba } from '@/lib/useTituloAba'

const esquema = z.object({
  email: z.string().min(1, 'Informe o e-mail.').pipe(z.email('Informe um e-mail válido, como nome@empresa.com.br.')),
  senha: z.string().min(1, 'Informe a senha.'),
})
type Dados = z.infer<typeof esquema>

export function Entrar() {
  useTituloAba('Entrar')
  const { usuario, entrar } = useSessao()
  const navegar = useNavigate()
  const local = useLocation()
  const estado = local.state as { de?: string; contaCriada?: string } | null
  const destino = estado?.de
  // Quem acabou de aceitar um convite chega com o e-mail já preenchido.
  const contaCriada = estado?.contaCriada

  const { register, handleSubmit, formState } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { email: contaCriada ?? '', senha: '' },
  })

  const login = useMutation({
    mutationFn: (dados: Dados) => entrar(dados.email.trim(), dados.senha),
    onSuccess: (pessoa) => navegar(destino ?? paginaInicialDo(pessoa.papel), { replace: true }),
  })

  if (usuario === undefined) return <Carregando />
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
            {contaCriada && <Aviso>Conta criada. Entre com o seu e-mail e a senha que você escolheu.</Aviso>}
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

          {MODO_DEMO && (
          <>
          <Divisoria />
          <section aria-labelledby="atalhos" className="flex flex-col gap-2">
            <TituloSecao id="atalhos" tamanho="rotulo">
              Atalhos da demonstração
            </TituloSecao>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {PERSONAS_DEMO.map((pessoa) => (
                <li key={pessoa.email}>
                  <BotaoAtalho
                    acao={`Entrar como ${pessoa.primeiroNome}`}
                    detalhe={pessoa.cargo}
                    disabled={login.isPending}
                    onClick={() => login.mutate({ email: pessoa.email, senha: SENHA_DEMO })}
                  />
                </li>
              ))}
            </ul>
          </section>
          </>
          )}
        </div>
      </main>
    </div>
  )
}

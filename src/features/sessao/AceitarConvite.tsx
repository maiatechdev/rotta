import { Botao } from '@/components/Botao'
import { Campo } from '@/components/Campo'
import { LinkTexto } from '@/components/LinkTexto'
import { MensagemErro } from '@/components/MensagemErro'
import { PainelMarca } from '@/components/PainelMarca'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloPagina } from '@/components/TituloPagina'
import type { AceiteConvite, ContaCriada } from '@/domain/tipos'
import { api, ApiError } from '@/lib/api'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useTituloAba } from '@/lib/useTituloAba'

const esquema = z
  .object({
    nome: z.string().trim().min(3, 'Informe o seu nome completo.').max(200, 'Use até 200 caracteres no nome.'),
    cargo: z.string().trim().min(2, 'Informe o seu cargo.').max(200, 'Use até 200 caracteres no cargo.'),
    senha: z.string().min(8, 'Use uma senha com pelo menos 8 caracteres.').max(128, 'Use uma senha com até 128 caracteres.'),
    confirmacao: z.string(),
  })
  .refine((d) => d.senha === d.confirmacao, { path: ['confirmacao'], message: 'Repita a mesma senha.' })
type Dados = z.infer<typeof esquema>

/**
 * Aceite do convite (#61), aberto pelo link que a gestora repassa: /convite#<token>.
 * O token fica no fragmento da URL, que não vai ao servidor; aqui ele segue no corpo do pedido.
 * A conta criada não abre sessão: a pessoa entra em seguida, com o e-mail do convite.
 */
export function AceitarConvite() {
  useTituloAba('Aceitar convite')
  const local = useLocation()
  const navegar = useNavigate()
  const token = local.hash.replace(/^#/, '')

  const { register, handleSubmit, formState } = useForm<Dados>({ resolver: zodResolver(esquema), mode: 'onTouched' })

  const aceite = useMutation({
    mutationFn: (dados: Dados) =>
      api.post<ContaCriada>('/api/convites/aceite', { token, nome: dados.nome, cargo: dados.cargo, senha: dados.senha } satisfies AceiteConvite),
    onSuccess: (conta) => navegar('/entrar', { replace: true, state: { contaCriada: conta.email } }),
  })

  return (
    <div className="grid min-h-screen grid-cols-[minmax(280px,5fr)_7fr] max-md:grid-cols-1">
      <PainelMarca />

      <main className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <TituloPagina>Aceitar convite</TituloPagina>
          {token ? (
            <form onSubmit={handleSubmit((dados) => aceite.mutate(dados))} noValidate aria-label="Criar a sua conta" className="flex flex-col gap-4">
              <TextoSecundario as="p" tamanho="corpo">Crie a sua conta para entrar na Rotta com o papel do convite.</TextoSecundario>
              <Campo rotulo="Nome completo" autoComplete="name" erro={formState.errors.nome?.message} {...register('nome')} />
              <Campo rotulo="Cargo" autoComplete="organization-title" erro={formState.errors.cargo?.message} {...register('cargo')} />
              <Campo rotulo="Senha (mínimo de 8 caracteres)" type="password" autoComplete="new-password" erro={formState.errors.senha?.message} {...register('senha')} />
              <Campo rotulo="Repita a senha" type="password" autoComplete="new-password" erro={formState.errors.confirmacao?.message} {...register('confirmacao')} />
              {aceite.isError && (
                <MensagemErro anunciar>
                  {aceite.error instanceof ApiError ? aceite.error.message : 'Não foi possível criar a conta. Tente de novo.'}
                </MensagemErro>
              )}
              <Botao type="submit" variante="primario" disabled={aceite.isPending}>
                {aceite.isPending ? 'Criando conta' : 'Criar conta'}
              </Botao>
            </form>
          ) : (
            <p className="m-0">Este link de convite está incompleto. Abra o link inteiro que você recebeu ou peça um link novo à gestão do projeto.</p>
          )}
          <LinkTexto to="/entrar">Já tenho conta</LinkTexto>
        </div>
      </main>
    </div>
  )
}

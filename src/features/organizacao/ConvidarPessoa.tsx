import { Botao } from '@/components/Botao'
import { Campo } from '@/components/Campo'
import { PainelLateral } from '@/components/PainelLateral'
import { Selecao } from '@/components/Selecao'
import type { Papel } from '@/domain/tipos'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { useEmpresas } from '@/lib/pessoas'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { useConvidar } from './consultas'

const PAPEIS: Papel[] = ['Pesquisador', 'GestorPMO', 'RepresentanteEmpresa']

const esquema = z
  .object({
    email: z.string().trim().min(1, 'Informe o e-mail.').pipe(z.email('Informe um e-mail válido, como nome@empresa.com.br.')),
    papel: z.enum(['Pesquisador', 'GestorPMO', 'RepresentanteEmpresa']),
    empresaId: z.string(),
  })
  .superRefine((d, ctx) => {
    if (d.papel === 'RepresentanteEmpresa' && !d.empresaId) {
      ctx.addIssue({ code: 'custom', path: ['empresaId'], message: 'Escolha a empresa que a pessoa representa.' })
    }
  })
type Dados = z.infer<typeof esquema>

interface Props {
  aberto: boolean
  onFechar: () => void
  aoEnviar: (email: string) => void
  devolverFoco: () => void
}

export function ConvidarPessoa({ aberto, onFechar, aoEnviar, devolverFoco }: Props) {
  const empresas = useEmpresas()
  const convidar = useConvidar()
  const { register, handleSubmit, control, watch, reset, formState } = useForm<Dados>({
    resolver: zodResolver(esquema),
    mode: 'onTouched',
    defaultValues: { email: '', papel: 'Pesquisador', empresaId: '' },
  })
  const papel = watch('papel')

  const fechar = () => {
    reset()
    convidar.reset()
    onFechar()
  }

  const enviar = handleSubmit((dados) => {
    convidar.mutate(
      { email: dados.email, papel: dados.papel, empresaId: dados.papel === 'RepresentanteEmpresa' ? dados.empresaId : undefined },
      {
        onSuccess: () => {
          aoEnviar(dados.email)
          fechar()
        },
      },
    )
  })

  return (
    <PainelLateral
      aberto={aberto}
      onFechar={fechar}
      titulo="Convidar pessoa"
      descricao="A pessoa recebe um convite por e-mail e entra com o papel escolhido."
      onCloseAutoFocus={(evento) => {
        evento.preventDefault()
        devolverFoco()
      }}
    >
      <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-1 flex-col gap-4">
        <Campo rotulo="E-mail" type="email" autoComplete="off" erro={formState.errors.email?.message ?? (convidar.isError ? convidar.error.message : undefined)}
          {...register('email', { onChange: () => convidar.isError && convidar.reset() })} />
        <Controller
          control={control}
          name="papel"
          render={({ field }) => (
            <Selecao
              rotulo="Papel"
              opcoes={PAPEIS.map((p) => ROTULO_PAPEL[p])}
              valor={ROTULO_PAPEL[field.value]}
              aoMudar={(rotulo) => field.onChange(PAPEIS.find((p) => ROTULO_PAPEL[p] === rotulo))}
            />
          )}
        />
        {papel === 'RepresentanteEmpresa' && (
          <Controller
            control={control}
            name="empresaId"
            render={({ field }) => (
              <Selecao
                rotulo="Empresa"
                opcoes={empresas.map((e) => e.nome)}
                valor={empresas.find((e) => e.id === field.value)?.nome ?? ''}
                aoMudar={(nome) => field.onChange(empresas.find((e) => e.nome === nome)?.id ?? '')}
              />
            )}
          />
        )}
        <div className="mt-auto flex items-center gap-3">
          <Botao type="submit" variante="primario" disabled={convidar.isPending}>
            {convidar.isPending ? 'Enviando convite' : 'Enviar convite'}
          </Botao>
          <Botao onClick={fechar}>Cancelar</Botao>
        </div>
      </form>
    </PainelLateral>
  )
}

import { Botao } from '@/components/Botao'
import { Campo } from '@/components/Campo'
import { PainelLateral } from '@/components/PainelLateral'
import { Selecao } from '@/components/Selecao'
import type { Papel } from '@/domain/tipos'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { useEmpresas } from '@/lib/pessoas'
import { formatarData } from '@/lib/datas'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { copiar, linkDoConvite, useConvidar } from './consultas'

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
  // O MVP não envia e-mail: depois de criar, o painel mostra o link para a gestora repassar.
  const [criado, setCriado] = useState<{ email: string; link: string; expiraEm: string } | null>(null)
  const [copia, setCopia] = useState<'copiado' | 'falhou' | null>(null)

  const fechar = () => {
    reset()
    convidar.reset()
    setCriado(null)
    setCopia(null)
    onFechar()
  }

  const enviar = handleSubmit((dados) => {
    convidar.mutate(
      { email: dados.email, papel: dados.papel, empresaId: dados.papel === 'RepresentanteEmpresa' ? dados.empresaId : undefined },
      {
        onSuccess: (convite) => {
          aoEnviar(convite.email)
          setCriado({ email: convite.email, link: linkDoConvite(convite.token), expiraEm: convite.expiraEm })
        },
      },
    )
  })

  return (
    <PainelLateral
      aberto={aberto}
      onFechar={fechar}
      titulo="Convidar pessoa"
      descricao="A pessoa entra com o papel escolhido. Depois de criar o convite, copie o link e envie para ela."
      onCloseAutoFocus={(evento) => {
        evento.preventDefault()
        devolverFoco()
      }}
    >
      {criado ? (
        <div className="flex flex-1 flex-col gap-4">
          <p className="m-0">
            Convite criado para <strong>{criado.email}</strong>. Copie o link e envie para a pessoa. Ele vale até{' '}
            {formatarData(criado.expiraEm)} e só pode ser usado uma vez.
          </p>
          <Campo rotulo="Link do convite" value={criado.link} readOnly onFocus={(e) => e.currentTarget.select()} />
          <p role="status" className="m-0 min-h-6 text-pequeno">
            {copia === 'copiado' && 'Link copiado.'}
            {copia === 'falhou' && 'Não foi possível copiar. Selecione o link e copie.'}
          </p>
          <div className="mt-auto flex items-center gap-3">
            <Botao variante="primario" onClick={() => void copiar(criado.link).then((ok) => setCopia(ok ? 'copiado' : 'falhou'))}>
              Copiar link
            </Botao>
            <Botao onClick={fechar}>Concluir</Botao>
          </div>
        </div>
      ) : (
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
            {convidar.isPending ? 'Criando convite' : 'Criar convite'}
          </Botao>
          <Botao onClick={fechar}>Cancelar</Botao>
        </div>
      </form>
      )}
    </PainelLateral>
  )
}

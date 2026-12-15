import { Botao } from '@/components/Botao'
import { MensagemErro } from '@/components/MensagemErro'
import { Campo } from '@/components/Campo'
import { CampoTexto } from '@/components/CampoTexto'
import { PainelLateral } from '@/components/PainelLateral'
import { Selecao } from '@/components/Selecao'
import type { MarcoDetalhe, ProjetoDetalhe } from '@/domain/tipos'
import { formatarData } from '@/lib/datas'
import { usePesquisadores } from '@/lib/pessoas'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCriarEntrega } from './consultas'

interface Props {
  projeto: ProjetoDetalhe
  marco: MarcoDetalhe
  aberto: boolean
  onFechar: () => void
  devolverFoco: () => void
}

export function NovaEntrega({ projeto, marco, aberto, onFechar, devolverFoco }: Props) {
  const pesquisadores = usePesquisadores()
  const criar = useCriarEntrega(projeto.id)
  const esquema = z.object({
    titulo: z.string().trim().min(3, 'Dê um título com pelo menos 3 letras.'),
    descricao: z.string(),
    responsavelId: z.string().min(1, 'Escolha quem vai entregar.'),
    prazo: z
      .string()
      .min(1, 'Informe o prazo.')
      .refine((d) => !d || (d >= projeto.inicio && d <= projeto.fim), `Use uma data entre ${formatarData(projeto.inicio)} e ${formatarData(projeto.fim)}.`),
  })
  type Dados = z.infer<typeof esquema>

  const { register, handleSubmit, control, reset, formState } = useForm<Dados>({
    resolver: zodResolver(esquema),
    mode: 'onTouched',
    values: { titulo: '', descricao: '', responsavelId: pesquisadores[0]?.id ?? '', prazo: marco.prazo },
    // Os valores iniciais vêm do projeto, que pode ser recarregado com o painel aberto: o que a
    // pessoa já digitou não pode sumir.
    resetOptions: { keepDirtyValues: true },
  })
  const { errors } = formState

  const fechar = () => {
    reset()
    criar.reset()
    onFechar()
  }

  const enviar = handleSubmit((dados) => criar.mutate({ ...dados, marcoId: marco.id }, { onSuccess: fechar }))

  return (
    <PainelLateral
      aberto={aberto}
      onFechar={fechar}
      titulo="Nova entrega"
      descricao={`Marco ${marco.ordem}: ${marco.titulo}.`}
      onCloseAutoFocus={(evento) => {
        evento.preventDefault()
        devolverFoco()
      }}
    >
      <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-1 flex-col gap-4 overflow-y-auto">
        <Campo rotulo="Título" autoComplete="off" erro={errors.titulo?.message} {...register('titulo')} />
        <CampoTexto rotulo="Descrição (opcional)" {...register('descricao')} />
        <Controller
          control={control}
          name="responsavelId"
          render={({ field }) => (
            <Selecao
              rotulo="Responsável"
              opcoes={pesquisadores.map((p) => p.nome)}
              valor={pesquisadores.find((p) => p.id === field.value)?.nome ?? ''}
              aoMudar={(nome) => field.onChange(pesquisadores.find((p) => p.nome === nome)?.id ?? '')}
            />
          )}
        />
        <Campo rotulo="Prazo" type="date" erro={errors.prazo?.message} {...register('prazo')} />
        {criar.isError && (
          <MensagemErro anunciar>
            {criar.error.message}
          </MensagemErro>
        )}
        <div className="mt-auto flex items-center gap-3">
          <Botao type="submit" variante="primario" disabled={criar.isPending}>
            {criar.isPending ? 'Criando entrega' : 'Criar entrega'}
          </Botao>
          <Botao onClick={fechar}>Cancelar</Botao>
        </div>
      </form>
    </PainelLateral>
  )
}

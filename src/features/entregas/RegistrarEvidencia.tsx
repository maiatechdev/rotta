import { BarraProgresso } from '@/components/BarraProgresso'
import { TextoSecundario } from '@/components/TextoSecundario'
import { MensagemErro } from '@/components/MensagemErro'
import { Botao } from '@/components/Botao'
import { CampoTexto } from '@/components/CampoTexto'
import { CampoUpload } from '@/components/CampoUpload'
import { PainelLateral } from '@/components/PainelLateral'
import type { Entrega } from '@/domain/tipos'
import { useRegistrarEvidencia } from '@/features/projetos/consultas'
import { ApiError } from '@/lib/api'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'

const LIMITE_MB = 20
const MSG_TAMANHO = `Não foi possível enviar o arquivo. Ele precisa ter até ${LIMITE_MB} MB.`

const esquema = z.object({
  arquivo: z
    .custom<File>((v) => v instanceof File, 'Selecione um arquivo para enviar.')
    .refine((f) => f.size <= LIMITE_MB * 1024 * 1024, MSG_TAMANHO),
  descricao: z
    .string()
    .trim()
    .min(1, 'Descreva a evidência em uma frase.')
    .max(280, 'Use até 280 caracteres.'),
})
type Dados = z.infer<typeof esquema>

interface Props {
  entrega: Entrega
  aberto: boolean
  onFechar: () => void
  onRegistrada: () => void
  /** Quem deve receber o foco quando o painel fechar (o botão que o abriu). */
  devolverFoco?: () => void
}

/** T6: registrar uma evidência precisa ser mais rápido do que mandar um e-mail. */
export function RegistrarEvidencia({ entrega, aberto, onFechar, onRegistrada, devolverFoco }: Props) {
  const registrar = useRegistrarEvidencia(entrega.id)
  const { control, register, handleSubmit, formState, reset, watch, trigger } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { arquivo: undefined, descricao: '' },
  })
  const [progresso, setProgresso] = useState<number | null>(null)
  const descricao = watch('descricao') ?? ''
  const ocupado = progresso !== null || registrar.isPending

  function enviar(dados: Dados) {
    // O arquivo vai de verdade para a API; a barra mostra o progresso real do envio.
    setProgresso(0)
    registrar.mutate(
      { arquivo: dados.arquivo, descricao: dados.descricao, aoProgresso: (fracao) => setProgresso(Math.round(fracao * 100)) },
      {
        onSuccess: () => {
          reset()
          onFechar()
          onRegistrada()
        },
        onSettled: () => setProgresso(null),
      },
    )
  }

  function fechar() {
    if (ocupado) return
    reset()
    registrar.reset()
    onFechar()
  }

  return (
    <PainelLateral
      aberto={aberto}
      onFechar={fechar}
      titulo="Registrar evidência"
      descricao={`Anexe a prova de "${entrega.titulo}". A empresa parceira é avisada ao enviar.`}
      onCloseAutoFocus={(evento) => {
        if (!devolverFoco) return
        evento.preventDefault()
        devolverFoco()
      }}
      onOpenAutoFocus={(evento) => {
        evento.preventDefault()
        ;(evento.currentTarget as HTMLElement).querySelector<HTMLInputElement>('input[type="file"]')?.focus()
      }}
    >
      <form onSubmit={handleSubmit(enviar)} noValidate aria-label="Registrar evidência" className="flex flex-1 flex-col gap-4">
        <Controller
          control={control}
          name="arquivo"
          render={({ field, fieldState }) => (
            <CampoUpload
              rotulo="Arquivo"
              arquivo={field.value ?? null}
              onChange={(arquivo) => {
                field.onChange(arquivo ?? undefined)
                // O limite de 20 MB aparece na hora em que o arquivo é escolhido, não só ao enviar.
                if (arquivo) void trigger('arquivo')
              }}
              erro={fieldState.error?.message}
            />
          )}
        />
        <div className="flex flex-col gap-1">
          <CampoTexto
            rotulo="Descrição curta"
            placeholder="O que este arquivo comprova?"
            erro={formState.errors.descricao?.message}
            {...register('descricao')}
          />
          <TextoSecundario as="p" numeros alinhar="fim">{descricao.length} de 280</TextoSecundario>
        </div>
        {progresso !== null && (
          <div role="status" className="flex flex-col gap-1">
            <TextoSecundario as="span" tamanho="pequeno">Enviando arquivo</TextoSecundario>
            <BarraProgresso valor={progresso} total={100} rotulo="Progresso do envio" />
          </div>
        )}
        {registrar.isError && (
          <MensagemErro anunciar>
            {registrar.error instanceof ApiError ? registrar.error.message : 'Não foi possível registrar a evidência. Tente de novo.'}
          </MensagemErro>
        )}
        <div className="mt-auto flex flex-col gap-2">
          <Botao type="submit" variante="primario" disabled={ocupado}>
            Enviar para aprovação
          </Botao>
          <Botao onClick={fechar} disabled={ocupado}>
            Cancelar
          </Botao>
        </div>
      </form>
    </PainelLateral>
  )
}

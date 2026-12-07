import { Botao } from '@/components/Botao'
import { MensagemErro } from '@/components/MensagemErro'
import { CampoTexto } from '@/components/CampoTexto'
import { ApiError } from '@/lib/api'
import { useDecidirEntrega } from '@/features/projetos/consultas'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const esquema = z.object({ comentario: z.string().max(500, 'Use até 500 caracteres.') })
type Dados = z.infer<typeof esquema>

interface Props {
  entregaId: string
  onDecidida: (decisao: 'aprovar' | 'devolver') => void
}

/** A empresa aprova ou devolve com comentário. Devolver exige dizer o que mudar. */
export function DecisaoDaEmpresa({ entregaId, onDecidida }: Props) {
  const decidir = useDecidirEntrega(entregaId, onDecidida)
  const { register, handleSubmit, setError, formState } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { comentario: '' },
  })

  const enviar = (decisao: 'aprovar' | 'devolver') =>
    handleSubmit((dados) => {
      const comentario = dados.comentario.trim()
      if (decisao === 'devolver' && !comentario) {
        setError('comentario', { message: 'Escreva o que precisa mudar para devolver a entrega.' })
        return
      }
      decidir.mutate({ decisao, comentario })
    })

  return (
    <form onSubmit={enviar('aprovar')} noValidate aria-label="Decisão sobre a entrega" className="flex flex-col gap-3">
      <CampoTexto
        rotulo="Comentário da decisão"
        ajuda="Opcional para aprovar. Obrigatório para devolver."
        erro={formState.errors.comentario?.message}
        {...register('comentario')}
      />
      {decidir.isError && (
        <MensagemErro anunciar>
          {decidir.error instanceof ApiError ? decidir.error.message : 'Não foi possível registrar a decisão. Tente de novo.'}
        </MensagemErro>
      )}
      <Botao type="submit" variante="primario" disabled={decidir.isPending}>
        Aprovar entrega
      </Botao>
      <Botao variante="secundario" disabled={decidir.isPending} onClick={() => void enviar('devolver')()}>
        Devolver com comentário
      </Botao>
    </form>
  )
}

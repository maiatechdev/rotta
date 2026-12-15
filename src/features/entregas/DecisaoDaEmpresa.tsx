import { Botao } from '@/components/Botao'
import { Confirmacao } from '@/components/Confirmacao'
import { MensagemErro } from '@/components/MensagemErro'
import { CampoTexto } from '@/components/CampoTexto'
import { TextoSecundario } from '@/components/TextoSecundario'
import type { Entrega } from '@/domain/tipos'
import { ApiError } from '@/lib/api'
import { useDecidirEntrega } from '@/features/projetos/consultas'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const esquema = z.object({ comentario: z.string().max(500, 'Use até 500 caracteres.') })
type Dados = z.infer<typeof esquema>

interface Props {
  entrega: Entrega
  onDecidida: (decisao: 'aprovar' | 'devolver') => void
}

/**
 * A empresa aprova ou devolve com comentário. Devolver exige dizer o que mudar. Aprovar pede
 * confirmação (#34): a aprovação vai para o relatório do financiador e não volta atrás.
 */
export function DecisaoDaEmpresa({ entrega, onDecidida }: Props) {
  const decidir = useDecidirEntrega(entrega.id, onDecidida)
  const [aprovacao, setAprovacao] = useState<{ comentario: string } | null>(null)
  const botaoAprovar = useRef<HTMLButtonElement>(null)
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
      if (decisao === 'aprovar') {
        decidir.reset()
        setAprovacao({ comentario })
        return
      }
      decidir.mutate({ decisao, comentario })
    })

  const voltar = () => {
    setAprovacao(null)
    // O botão volta a existir no próximo quadro: o foco espera por ele.
    requestAnimationFrame(() => botaoAprovar.current?.focus())
  }

  const erro = decidir.isError && (
    <MensagemErro anunciar>
      {decidir.error instanceof ApiError ? decidir.error.message : 'Não foi possível registrar a decisão. Tente de novo.'}
    </MensagemErro>
  )

  return (
    <form onSubmit={enviar('aprovar')} noValidate aria-label="Decisão sobre a entrega" className="flex flex-col gap-3">
      <CampoTexto
        rotulo="Comentário da decisão"
        ajuda="Opcional para aprovar. Obrigatório para devolver."
        erro={formState.errors.comentario?.message}
        readOnly={aprovacao !== null}
        {...register('comentario')}
      />
      {aprovacao ? (
        <Confirmacao
          titulo={`Aprovar "${entrega.titulo}"?`}
          rotuloConfirmar="Confirmar aprovação"
          aoConfirmar={() => decidir.mutate({ decisao: 'aprovar', comentario: aprovacao.comentario })}
          aoVoltar={voltar}
          ocupado={decidir.isPending}
        >
          <TextoSecundario as="p" tamanho="pequeno" tom="principal">{resumoEvidencias(entrega)}</TextoSecundario>
          <TextoSecundario as="p" tamanho="pequeno" tom="principal">A aprovação entra no relatório do período e não pode ser desfeita.</TextoSecundario>
          {erro}
        </Confirmacao>
      ) : (
        <>
          {erro}
          <Botao ref={botaoAprovar} type="submit" variante="primario" disabled={decidir.isPending}>
            Aprovar entrega
          </Botao>
          <Botao variante="secundario" disabled={decidir.isPending} onClick={() => void enviar('devolver')()}>
            Devolver com comentário
          </Botao>
        </>
      )}
    </form>
  )
}

function resumoEvidencias(entrega: Entrega): string {
  const nomes = entrega.evidencias.map((e) => e.nomeArquivo)
  if (nomes.length === 0) return 'Esta entrega não tem evidência registrada.'
  if (nomes.length === 1) return `Evidência: ${nomes[0]}.`
  return `${nomes.length} evidências: ${nomes.join(', ')}.`
}

import { Botao } from '@/components/Botao'
import { CampoTexto } from '@/components/CampoTexto'
import { useComentar } from '@/features/projetos/consultas'
import { useState, type FormEvent } from 'react'

/** Conversa da entrega: qualquer pessoa que a enxerga pode responder. */
export function NovoComentario({ entregaId }: { entregaId: string }) {
  const comentar = useComentar(entregaId)
  const [texto, setTexto] = useState('')
  const [vazio, setVazio] = useState(false)

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!texto.trim()) {
      setVazio(true)
      return
    }
    comentar.mutate(texto.trim(), { onSuccess: () => setTexto('') })
  }

  return (
    <form noValidate onSubmit={enviar} aria-label="Novo comentário" className="mt-3 flex flex-col items-start gap-2">
      <div className="w-full">
        <CampoTexto
          rotulo="Responder"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setVazio(false)
          }}
          erro={vazio ? 'Escreva o comentário antes de enviar.' : comentar.error?.message}
        />
      </div>
      <Botao type="submit" disabled={comentar.isPending}>
        {comentar.isPending ? 'Enviando' : 'Comentar'}
      </Botao>
    </form>
  )
}

import { Botao } from '@/components/Botao'
import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  /** Pergunta curta com o objeto da ação: Aprovar "Base de dados de ciclos de carga"? */
  titulo: string
  /** O que acontece e o que não volta atrás. */
  children: ReactNode
  rotuloConfirmar: string
  aoConfirmar: () => void
  /** Volta sem fazer nada. Esc faz o mesmo. */
  aoVoltar: () => void
  /** Enquanto a ação roda: os botões ficam desativados. */
  ocupado?: boolean
  /** Leva o foco para a pergunta ao aparecer. Desligue só em vitrines, como o /kit. */
  focarAoAbrir?: boolean
}

/**
 * Segundo passo de uma ação que não se desfaz (aprovar uma entrega): aparece no lugar dos botões,
 * com o resumo do que vai ser registrado. Ao abrir, o foco vai para a pergunta, para o leitor de
 * tela anunciar; Esc ou "Voltar" desistem.
 */
export function Confirmacao({ titulo, children, rotuloConfirmar, aoConfirmar, aoVoltar, ocupado = false, focarAoAbrir = true }: Props) {
  const id = useId()
  const pergunta = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (focarAoAbrir) pergunta.current?.focus()
  }, [focarAoAbrir])

  return (
    <div
      role="group"
      aria-labelledby={id}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape' && !ocupado) {
          evento.stopPropagation()
          aoVoltar()
        }
      }}
      className="flex animate-aparece flex-col gap-3 rounded-md border border-line-strong bg-raised p-4"
    >
      <p id={id} ref={pergunta} tabIndex={-1} className="m-0 font-semibold outline-none">
        {titulo}
      </p>
      <div className="flex flex-col gap-2">{children}</div>
      <Botao variante="primario" disabled={ocupado} onClick={aoConfirmar}>
        {rotuloConfirmar}
      </Botao>
      <Botao variante="secundario" disabled={ocupado} onClick={aoVoltar}>
        Voltar
      </Botao>
    </div>
  )
}

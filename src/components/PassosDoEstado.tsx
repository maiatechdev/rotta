import type { EstadoEntrega } from '@/domain/tipos'
import { cn } from '@/lib/cn'
import { Check, CornerUpLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const PASSOS = ['Planejada', 'Em execução', 'Aguardando aprovação', 'Aprovada'] as const

/** Posição do passo atual. A Devolvida volta ao passo Em execução. */
function indiceAtual(estado: EstadoEntrega): number {
  return estado === 'Devolvida' ? 1 : PASSOS.indexOf(estado)
}

/**
 * Ciclo de vida da entrega, na vertical: forma e texto dizem onde ela está (verificado,
 * meio cheio, contorno). Não é um fluxo estritamente linear, por isso a devolução aparece
 * como um desvio escrito.
 */
export function PassosDoEstado({ estado }: { estado: EstadoEntrega }) {
  const atual = indiceAtual(estado)
  // Único movimento da tela: quando o estado muda depois de aberta, o passo novo "assenta" uma vez.
  const anterior = useRef(estado)
  const [pulso, setPulso] = useState(0)
  useEffect(() => {
    if (anterior.current !== estado) {
      anterior.current = estado
      setPulso((p) => p + 1)
    }
  }, [estado])
  const concluida = estado === 'Aprovada'
  return (
    <ol aria-label="Passos da entrega" className="m-0 list-none p-0">
      {PASSOS.map((passo, i) => {
        const feito = i < atual || concluida
        const agora = i === atual && !concluida
        return (
          <li key={passo} aria-current={agora ? 'step' : undefined} className="relative flex gap-3 pb-5 last:pb-0">
            {i < PASSOS.length - 1 && (
              <span aria-hidden className={cn('absolute left-[9px] top-5 h-[calc(100%-12px)] w-0.5', feito ? 'bg-apoio' : 'bg-line')} />
            )}
            <span
              aria-hidden
              key={`${i}-${agora || (concluida && i === PASSOS.length - 1) ? pulso : 0}`}
              className={cn(
                'relative mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                pulso > 0 && (agora || (concluida && i === PASSOS.length - 1)) && 'motion-safe:animate-[assenta_450ms_cubic-bezier(0.16,1,0.3,1)]',
                feito ? 'border-apoio bg-apoio text-on-apoio' : agora ? 'border-apoio bg-raised' : 'border-line-strong bg-raised',
              )}
            >
              {feito && <Check size={12} strokeWidth={3} />}
              {agora && <span className="size-2 rounded-full bg-apoio" />}
            </span>
            <span className="min-w-0">
              <span className={cn('block leading-6', agora ? 'font-semibold' : feito ? '' : 'text-muted')}>
                {passo}
                <span className="sr-only">{feito ? ' (concluído)' : agora ? ' (passo atual)' : ' (ainda não)'}</span>
              </span>
              {agora && estado === 'Devolvida' && (
                <span className="mt-1 flex items-start gap-1 text-[13px] text-muted">
                  <CornerUpLeft aria-hidden size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  Devolvida pela empresa. Volta para Em execução até um novo envio.
                </span>
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

import { cn } from '@/lib/cn'
import { Check, CornerUpLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { formaChevron } from './formas'

export interface Passo {
  rotulo: string
  estado: 'feito' | 'atual' | 'futuro'
  /** Desvio explicado em texto, por exemplo uma devolução. */
  desvio?: string
}

interface Props {
  passos: Passo[]
  /** Nome da sequência para leitores de tela. */
  rotulo: string
  /**
   * `horizontal`: passos de um assistente, em chevrons. `vertical`: ciclo de um objeto (estado da
   * entrega). O estado é sempre forma mais texto: verificado, meio cheio, contorno.
   */
  orientacao?: 'horizontal' | 'vertical'
}

/** Quando o passo atual muda com a tela aberta, ele "assenta" uma vez. É o único movimento. */
function usePulso(chave: string) {
  const anterior = useRef(chave)
  const [pulso, setPulso] = useState(0)
  useEffect(() => {
    if (anterior.current !== chave) {
      anterior.current = chave
      setPulso((p) => p + 1)
    }
  }, [chave])
  return pulso
}

export function Passos({ passos, rotulo, orientacao = 'vertical' }: Props) {
  const indiceAtual = passos.findIndex((p) => p.estado === 'atual')
  const emFoco = indiceAtual >= 0 ? indiceAtual : passos.length - 1
  const pulso = usePulso(passos.map((p) => p.estado).join())

  if (orientacao === 'horizontal') {
    return (
      <ol aria-label={rotulo} className="m-0 flex list-none gap-1 p-0 text-[14px]">
        {passos.map((passo, i) => (
          <li key={passo.rotulo} aria-current={passo.estado === 'atual' ? 'step' : undefined} className="min-w-0 flex-1">
            <span
              style={{ clipPath: formaChevron(12, i === 0) }}
              className={cn(
                'flex h-11 items-center gap-2 pr-5 font-semibold',
                i === 0 ? 'pl-4' : 'pl-7',
                passo.estado === 'atual' ? 'bg-apoio text-on-apoio' : passo.estado === 'feito' ? 'bg-raised text-ink' : 'bg-line text-muted',
              )}
            >
              {passo.estado === 'feito' ? (
                <Check aria-hidden size={16} strokeWidth={2.5} className="shrink-0 text-aprovado" />
              ) : (
                <span className="numeros shrink-0 font-semibold">{i + 1}</span>
              )}
              <span className="truncate">
                <span className="sr-only">
                  Passo {i + 1} de {passos.length}:{' '}
                </span>
                {passo.rotulo}
                {passo.estado === 'feito' && <span className="sr-only"> (concluído)</span>}
              </span>
            </span>
          </li>
        ))}
      </ol>
    )
  }

  return (
    <ol aria-label={rotulo} className="m-0 list-none p-0">
      {passos.map((passo, i) => {
        const feito = passo.estado === 'feito'
        const agora = passo.estado === 'atual'
        const assenta = pulso > 0 && i === emFoco
        return (
          <li key={passo.rotulo} aria-current={agora ? 'step' : undefined} className="relative flex gap-3 pb-5 last:pb-0">
            {i < passos.length - 1 && (
              <span aria-hidden className={cn('absolute left-[9px] top-5 h-[calc(100%-12px)] w-0.5', feito ? 'bg-apoio' : 'bg-line')} />
            )}
            <span
              aria-hidden
              key={`${i}-${assenta ? pulso : 0}`}
              className={cn(
                'relative mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                assenta && 'motion-safe:animate-[assenta_450ms_cubic-bezier(0.16,1,0.3,1)]',
                feito ? 'border-apoio bg-apoio text-on-apoio' : agora ? 'border-apoio bg-raised' : 'border-line-strong bg-raised',
              )}
            >
              {feito && <Check size={12} strokeWidth={3} />}
              {agora && <span className="size-2 rounded-full bg-apoio" />}
            </span>
            <span className="min-w-0">
              <span className={cn('block leading-6', agora ? 'font-semibold' : feito ? '' : 'text-muted')}>
                {passo.rotulo}
                <span className="sr-only">{feito ? ' (concluído)' : agora ? ' (passo atual)' : ' (ainda não)'}</span>
              </span>
              {passo.desvio && (
                <span className="mt-1 flex items-start gap-1 text-pequeno text-muted">
                  <CornerUpLeft aria-hidden size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  {passo.desvio}
                </span>
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

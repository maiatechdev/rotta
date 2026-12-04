import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

type Tamanho = 'medio' | 'grande' | 'capa'

interface Props {
  valor: ReactNode
  /** Palavra depois do número: "dias". */
  unidade?: string
  tamanho?: Tamanho
}

const NUMERO: Record<Tamanho, string> = { medio: 'text-[40px]', grande: 'text-[56px]', capa: 'text-[72px]' }
const UNIDADE: Record<Tamanho, string> = { medio: 'font-semibold', grande: 'text-2xl font-bold', capa: 'text-2xl font-bold' }

/** O número mais importante de uma área, em algarismos de display. No máximo um por tela. */
export function NumeroDestaque({ valor, unidade, tamanho = 'grande' }: Props) {
  return (
    <span className={cn('flex items-baseline', tamanho === 'medio' ? 'gap-2' : 'gap-3')}>
      <span className={cn('numero-display', NUMERO[tamanho])}>{valor}</span>
      {unidade && <span className={UNIDADE[tamanho]}>{unidade}</span>}
    </span>
  )
}

interface PropsTitulo {
  id: string
  valor: number
  /** O que o número conta: "entregas para fazer agora". */
  children: ReactNode
}

/** Título de seção que começa por uma contagem: "2 entregas para fazer agora". */
export function TituloNumerico({ id, valor, children }: PropsTitulo) {
  return (
    <h2 id={id} className="mb-3 flex items-end gap-3 text-xl font-medium">
      <span className="numero-display text-[56px] text-apoio">{valor}</span>
      <span className="pb-1">{children}</span>
    </h2>
  )
}

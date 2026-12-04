import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

interface Props {
  legenda: string
  /** A legenda aparece como título do grupo; sem isso, fica só para leitores de tela. */
  legendaVisivel?: boolean
  children: ReactNode
  /** Disposição dos campos (grade, colunas). */
  className?: string
}

/** Campos que respondem à mesma pergunta, agrupados com `fieldset` e `legend`. */
export function GrupoCampos({ legenda, legendaVisivel = false, children, className }: Props) {
  return (
    <fieldset className={cn('m-0 border-0 p-0', className)}>
      <legend className={legendaVisivel ? 'mb-1 font-semibold' : 'sr-only'}>{legenda}</legend>
      {children}
    </fieldset>
  )
}

import { cn } from '@/lib/cn'
import type { HTMLAttributes } from 'react'

interface Props extends HTMLAttributes<HTMLDivElement> {
  /** `medio` (16 px) para conteúdo solto; `nenhum` quando o conteúdo tem o próprio espaço (listas, tabelas). */
  preenchimento?: 'nenhum' | 'medio'
}

/** Superfície elevada com borda fina. Sem sombra. Só para objeto clicável ou bloco de ação. */
export function Cartao({ preenchimento = 'nenhum', className, ...resto }: Props) {
  return <div className={cn('rounded-md border border-line bg-raised', preenchimento === 'medio' && 'p-4', className)} {...resto} />
}

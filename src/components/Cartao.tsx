import { cn } from '@/lib/cn'
import type { HTMLAttributes } from 'react'

/** Superfície elevada com borda fina. Sem sombra. */
export function Cartao({ className, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-md border border-line bg-raised', className)} {...resto} />
}

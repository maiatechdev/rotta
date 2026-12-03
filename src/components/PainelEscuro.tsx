import { cn } from '@/lib/cn'
import type { HTMLAttributes } from 'react'

/** Painel escuro de destaque: no máximo um por tela, com raio de 16 px e borda fina. */
export function PainelEscuro({ className, children, ...resto }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-lg border border-painel-linha bg-painel p-6 text-on-painel print:hidden',
        className,
      )}
      {...resto}
    >
      {children}
    </section>
  )
}

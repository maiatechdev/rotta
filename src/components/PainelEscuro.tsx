import { cn } from '@/lib/cn'
import type { HTMLAttributes } from 'react'

/**
 * Painel escuro de destaque: no máximo um por tela. Raio de 16 px, borda fina e os chevrons
 * da marca em tom muito baixo na metade direita, sempre atrás do conteúdo.
 */
export function PainelEscuro({ className, children, ...resto }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-lg border border-painel-linha bg-painel p-6 text-on-painel print:hidden',
        className,
      )}
      {...resto}
    >
      <div aria-hidden className="padrao-chevrons pointer-events-none absolute right-0 top-0 h-56 w-1/2 max-md:hidden" />
      <div className="relative">{children}</div>
    </section>
  )
}

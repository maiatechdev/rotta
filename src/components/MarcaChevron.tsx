import { cn } from '@/lib/cn'

interface Props {
  /** `cheio`: o triângulo do item ativo do menu. `traco`: a seta da tela de entrada. */
  variante?: 'cheio' | 'traco'
  className?: string
}

/** O chevron da marca como desenho isolado. Sempre decorativo: o sentido está no texto ao lado. */
export function MarcaChevron({ variante = 'cheio', className }: Props) {
  if (variante === 'traco') {
    return (
      <svg aria-hidden viewBox="0 0 48 96" className={cn('h-auto w-12', className)} fill="none" strokeWidth="8" strokeLinecap="square">
        <path d="M8 16 L40 48 L8 80" stroke="currentColor" />
      </svg>
    )
  }
  return (
    <svg aria-hidden viewBox="0 0 12 16" className={cn('h-4 w-3 shrink-0 fill-acento', className)}>
      <path d="M0 0 L12 8 L0 16 Z" />
    </svg>
  )
}

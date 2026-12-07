import { cn } from '@/lib/cn'

interface Props {
  atual: number
  meta: number
  className?: string
}

/** Escala de maturidade de 1 a 9: cheias até o nível atual, contorno azul na meta e contorno cinza nas outras. */
export function EscalaTRL({ atual, meta, className }: Props) {
  return (
    <div
      role="img"
      aria-label={`TRL atual ${atual}, meta ${meta}, em uma escala de 1 a 9`}
      className={cn('inline-flex items-center gap-2', className)}
    >
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: 9 }, (_, i) => {
          const nivel = i + 1
          return (
            <span
              key={nivel}
              className={cn(
                'h-2.5 w-2.5 rounded-sm border',
                nivel <= atual ? 'border-apoio-forte bg-apoio-forte' : nivel === meta ? 'border-apoio-forte bg-transparent' : 'border-line-strong bg-transparent',
              )}
            />
          )
        })}
      </span>
      <span aria-hidden className="numeros text-pequeno font-semibold">
        TRL {atual}
        <span className={'font-normal text-muted'}>, meta {meta}</span>
      </span>
    </div>
  )
}

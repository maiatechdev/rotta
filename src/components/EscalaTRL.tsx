import { cn } from '@/lib/cn'

interface Props {
  atual: number
  meta: number
  tom?: 'padrao' | 'painel'
  className?: string
}

/** Escala de maturidade de 1 a 9: células cheias até o nível atual e contorno na meta. */
export function EscalaTRL({ atual, meta, tom = 'padrao', className }: Props) {
  const painel = tom === 'painel'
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
                nivel <= atual
                  ? painel
                    ? 'border-on-painel bg-on-painel'
                    : 'border-apoio bg-apoio'
                  : nivel === meta
                    ? painel
                      ? 'border-on-painel bg-transparent'
                      : 'border-apoio bg-transparent'
                    : painel
                      ? 'border-on-painel/25 bg-on-painel/25'
                      : 'border-line bg-line',
              )}
            />
          )
        })}
      </span>
      <span aria-hidden className="numeros text-pequeno">
        TRL {atual}
        <span className={cn('font-normal', painel ? 'text-on-painel-muted' : 'text-muted')}> de {meta}</span>
      </span>
    </div>
  )
}

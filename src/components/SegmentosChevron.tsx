import { cn } from '@/lib/cn'

const FORMA = 'polygon(0 0, calc(100% - 5px) 0, 100% 50%, calc(100% - 5px) 100%, 0 100%, 5px 50%)'

interface Props {
  valor: number
  total: number
  /** Nome lido por leitores de tela, por exemplo "Entregas aprovadas". */
  rotulo: string
  /** `painel` ajusta as cores para o fundo escuro. */
  tom?: 'padrao' | 'painel'
  className?: string
}

/** Progresso em segmentos de chevron: cada unidade concluída é um segmento cheio. */
export function SegmentosChevron({ valor, total, rotulo, tom = 'padrao', className }: Props) {
  const cheio = tom === 'painel' ? 'bg-on-painel' : 'bg-apoio'
  const vazio = tom === 'painel' ? 'bg-on-painel/25' : 'bg-line'
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={valor}
      className={cn('flex gap-0.5', className)}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden
          style={{ clipPath: FORMA }}
          className={cn('h-3 min-w-3 flex-1 first:[clip-path:polygon(0_0,calc(100%-5px)_0,100%_50%,calc(100%-5px)_100%,0_100%)]', i < valor ? cheio : vazio)}
        />
      ))}
    </div>
  )
}

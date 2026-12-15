import { cn } from '@/lib/cn'
import { formaChevron } from './formas'

interface Props {
  valor: number
  total: number
  /** Nome lido por leitores de tela, por exemplo "Entregas aprovadas". */
  rotulo: string
  /** Largura relativa de cada segmento (por exemplo, meses de cada marco). Sem isso, todos iguais. */
  pesos?: number[]
  /** Só desenho, sem papel de progresso: quando a informação já está escrita ao lado. */
  decorativo?: boolean
  className?: string
}

/**
 * Progresso em segmentos de chevron, para contagens pequenas (marcos, entregas do período).
 * O segmento cheio é o chevron azul; o vazio é uma linha fina em `line-strong`. Cheio e vazio se
 * distinguem pela forma, não só pela cor, e a linha tem 3:1 contra o fundo nos dois temas (#38).
 */
export function SegmentosChevron({ valor, total, rotulo, pesos, decorativo = false, className }: Props) {
  return (
    <div
      role={decorativo ? undefined : 'progressbar'}
      aria-hidden={decorativo ? true : undefined}
      aria-label={decorativo ? undefined : rotulo}
      aria-valuemin={decorativo ? undefined : 0}
      aria-valuemax={decorativo ? undefined : total}
      aria-valuenow={decorativo ? undefined : valor}
      className={cn('flex gap-0.5', className)}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden
          style={{ flex: pesos ? `${pesos[i] ?? 1} 1 0` : undefined }}
          className={cn('flex h-3 min-w-3 items-center', !pesos && 'flex-1')}
        >
          {i < valor ? (
            <span style={{ clipPath: formaChevron(5, i === 0) }} className="h-full w-full bg-apoio-forte" />
          ) : (
            <span data-vazio className="h-0.5 w-full rounded-sm bg-line-strong" />
          )}
        </span>
      ))}
    </div>
  )
}

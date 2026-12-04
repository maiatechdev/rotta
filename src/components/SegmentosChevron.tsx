import { cn } from '@/lib/cn'
import { formaChevron } from './formas'

interface Props {
  valor: number
  total: number
  /** Nome lido por leitores de tela, por exemplo "Entregas aprovadas". */
  rotulo: string
  /** `painel` ajusta as cores para o fundo escuro. */
  tom?: 'padrao' | 'painel'
  /** Largura relativa de cada segmento (por exemplo, meses de cada marco). Sem isso, todos iguais. */
  pesos?: number[]
  /** Só desenho, sem papel de progresso: quando a informação já está escrita ao lado. */
  decorativo?: boolean
  className?: string
}

/** Progresso em segmentos de chevron, para contagens pequenas (marcos, entregas do período). */
export function SegmentosChevron({ valor, total, rotulo, tom = 'padrao', pesos, decorativo = false, className }: Props) {
  const cheio = tom === 'painel' ? 'bg-on-painel' : 'bg-apoio'
  const vazio = tom === 'painel' ? 'bg-on-painel/25' : 'bg-line'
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
          style={{ clipPath: formaChevron(5, i === 0), flex: pesos ? `${pesos[i] ?? 1} 1 0` : undefined }}
          className={cn('h-3 min-w-3', !pesos && 'flex-1', i < valor ? cheio : vazio)}
        />
      ))}
    </div>
  )
}

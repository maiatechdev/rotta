import { cn } from '@/lib/cn'

interface Props {
  valor: number
  total: number
  /** Nome lido por leitores de tela, por exemplo "Marcos concluídos". */
  rotulo: string
  /** `sobreApoio` para a barra dentro de um item selecionado (fundo azul). */
  tom?: 'padrao' | 'sobreApoio'
  /** Quando o mesmo número já está escrito ao lado, a barra é só desenho. */
  decorativa?: boolean
}

/**
 * Progresso contínuo. Para contagens pequenas (até 8), ver `SegmentosChevron`. O trilho é uma linha
 * fina em `line-strong` (3:1 contra o fundo) e o preenchido é mais alto: a parte feita se vê pela
 * forma, não só pela cor (#38).
 */
export function BarraProgresso({ valor, total, rotulo, tom = 'padrao', decorativa = false }: Props) {
  const percentual = total === 0 ? 0 : Math.round((valor / total) * 100)
  const sobreApoio = tom === 'sobreApoio'
  return (
    <div
      role={decorativa ? undefined : 'progressbar'}
      aria-hidden={decorativa ? true : undefined}
      aria-label={decorativa ? undefined : rotulo}
      aria-valuemin={decorativa ? undefined : 0}
      aria-valuemax={decorativa ? undefined : total}
      aria-valuenow={decorativa ? undefined : valor}
      className="relative flex h-1 w-full items-center"
    >
      <div aria-hidden data-vazio className={cn('absolute inset-x-0 rounded-sm', sobreApoio ? 'h-1 bg-on-apoio/30' : 'h-0.5 bg-line-strong')} />
      <div className={cn('relative h-1 rounded-sm', sobreApoio ? 'bg-on-apoio' : 'bg-apoio-forte')} style={{ width: `${percentual}%` }} />
    </div>
  )
}

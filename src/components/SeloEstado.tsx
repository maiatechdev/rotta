import type { EstadoEntrega, EstadoMarco, StatusProjeto } from '@/domain/tipos'
import { cn } from '@/lib/cn'
import { useMudanca } from '@/lib/useMudanca'
import { CircleCheck, CircleChevronRight, CircleDashed, CircleDot, Clock, CornerUpLeft, TriangleAlert, type LucideIcon } from 'lucide-react'

export type EstadoSelo = EstadoEntrega | EstadoMarco | StatusProjeto | 'Atrasada'

const ESTILO: Record<EstadoSelo, { cor: string; Icone: LucideIcon }> = {
  Planejada: { cor: 'text-muted', Icone: CircleDashed },
  Planejado: { cor: 'text-muted', Icone: CircleDashed },
  'Em execução': { cor: 'text-apoio', Icone: CircleDot },
  'Aguardando aprovação': { cor: 'text-acento-ink', Icone: Clock },
  Devolvida: { cor: 'text-ink', Icone: CornerUpLeft },
  Aprovada: { cor: 'text-aprovado', Icone: CircleCheck },
  Concluindo: { cor: 'text-apoio', Icone: CircleChevronRight }, // ícone próprio: não se confunde com "Em execução" (#40)
  Concluído: { cor: 'text-aprovado', Icone: CircleCheck },
  Atrasada: { cor: 'text-atrasado', Icone: TriangleAlert },
}

interface Props {
  estado: EstadoSelo
  /** Texto exibido, quando diferente do estado ("Atrasada há 4 dias"). */
  rotulo?: string
}

/**
 * Estado sempre com rótulo em texto e ícone, nunca só cor. Quando o estado muda com a tela aberta
 * (a entrega foi enviada, aprovada ou devolvida), o selo novo aparece em fade, uma vez.
 */
export function SeloEstado({ estado, rotulo }: Props) {
  const { cor, Icone } = ESTILO[estado]
  const mudancas = useMudanca(estado)
  return (
    <span
      key={mudancas}
      className={cn(
        mudancas > 0 && 'animate-aparece',
        'inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-1.5 py-px text-rotulo font-semibold leading-4',
        estado === 'Devolvida' ? 'border-line-strong' : 'border-current',
        cor,
      )}
    >
      <Icone aria-hidden size={13} strokeWidth={1.75} />
      {rotulo ?? estado}
    </span>
  )
}

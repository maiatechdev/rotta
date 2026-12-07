import type { EstadoEntrega, EstadoMarco, StatusProjeto } from '@/domain/tipos'
import { cn } from '@/lib/cn'
import { CircleCheck, CircleDashed, CircleDot, Clock, CornerUpLeft, TriangleAlert, type LucideIcon } from 'lucide-react'

export type EstadoSelo = EstadoEntrega | EstadoMarco | StatusProjeto | 'Atrasada'

const ESTILO: Record<EstadoSelo, { cor: string; Icone: LucideIcon }> = {
  Planejada: { cor: 'text-muted', Icone: CircleDashed },
  Planejado: { cor: 'text-muted', Icone: CircleDashed },
  'Em execução': { cor: 'text-apoio', Icone: CircleDot },
  'Aguardando aprovação': { cor: 'text-acento-ink', Icone: Clock },
  Devolvida: { cor: 'text-ink', Icone: CornerUpLeft },
  Aprovada: { cor: 'text-aprovado', Icone: CircleCheck },
  Concluindo: { cor: 'text-apoio', Icone: CircleDot },
  Concluído: { cor: 'text-aprovado', Icone: CircleCheck },
  Atrasada: { cor: 'text-atrasado', Icone: TriangleAlert },
}

interface Props {
  estado: EstadoSelo
  /** Texto exibido, quando diferente do estado ("Atrasada há 4 dias"). */
  rotulo?: string
}

/** Estado sempre com rótulo em texto e ícone, nunca só cor. */
export function SeloEstado({ estado, rotulo }: Props) {
  const { cor, Icone } = ESTILO[estado]
  return (
    <span
      className={cn(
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

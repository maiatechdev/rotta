import { estaAtrasada } from '@/domain/estados'
import type { DataISO, EstadoEntrega } from '@/domain/tipos'
import { HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { SeloEstado } from './SeloEstado'

interface Props {
  entrega: { estado: EstadoEntrega; prazo: DataISO }
  /** `relativo`: "Atrasada há 4 dias". `simples`: só "Atrasada" (documento impresso). */
  rotuloAtraso?: 'relativo' | 'simples'
  /** Mostra apenas o atraso, quando o estado já está dito pela coluna (quadro por estado). */
  soAtraso?: boolean
}

/**
 * O estado de uma entrega em selo. Esta é a única regra de selo de entrega do produto:
 * qualquer mudança (por exemplo, um selo só) acontece aqui e vale para todas as telas.
 */
export function SeloEntrega({ entrega, rotuloAtraso = 'relativo', soAtraso = false }: Props) {
  const atrasada = estaAtrasada(entrega, HOJE_DEMO)
  const seloAtraso = atrasada && (
    <SeloEstado estado="Atrasada" rotulo={rotuloAtraso === 'relativo' ? prazoRelativo(entrega.prazo, HOJE_DEMO, 'Atrasada') : undefined} />
  )
  if (soAtraso) return seloAtraso || null
  return (
    <span className="inline-flex flex-wrap gap-1">
      <SeloEstado estado={entrega.estado} />
      {seloAtraso}
    </span>
  )
}

import type { DataISO, Entrega, EstadoEntrega, EstadoMarco } from './tipos'
import { diasEntre } from '@/lib/datas'

/** Prazo vencido e entrega ainda não aprovada. */
export function estaAtrasada(entrega: Pick<Entrega, 'estado' | 'prazo'>, hoje: DataISO): boolean {
  return entrega.estado !== 'Aprovada' && diasEntre(entrega.prazo, hoje) > 0
}

/** O estado de um marco é derivado das entregas. */
export function estadoDoMarco(entregas: Array<Pick<Entrega, 'estado'>>): EstadoMarco {
  if (entregas.length > 0 && entregas.every((e) => e.estado === 'Aprovada')) return 'Concluído'
  if (entregas.every((e) => e.estado === 'Planejada')) return 'Planejado'
  return 'Em execução'
}

/** Quem pode agir em cada estado (usado para esconder ou mostrar as ações). */
export const ACOES_POR_ESTADO: Record<EstadoEntrega, { pesquisadorRegistra: boolean; empresaDecide: boolean }> = {
  Planejada: { pesquisadorRegistra: true, empresaDecide: false },
  'Em execução': { pesquisadorRegistra: true, empresaDecide: false },
  Devolvida: { pesquisadorRegistra: true, empresaDecide: false },
  'Aguardando aprovação': { pesquisadorRegistra: false, empresaDecide: true },
  Aprovada: { pesquisadorRegistra: false, empresaDecide: false },
}

import type { DataISO, Entrega, EstadoEntrega, EstadoMarco } from './tipos'
import { adicionarMeses, diasEntre } from '@/lib/datas'

/** Prazo vencido e entrega ainda não aprovada. */
export function estaAtrasada(entrega: Pick<Entrega, 'estado' | 'prazo'>, hoje: DataISO): boolean {
  return entrega.estado !== 'Aprovada' && diasEntre(entrega.prazo, hoje) > 0
}

/** Entra na prestação de contas o que vence até o fim do período ou já tem evidência registrada. */
export function entraNoPeriodo(entrega: Pick<Entrega, 'prazo' | 'evidencias'>, fimDoPeriodo: DataISO): boolean {
  return entrega.prazo <= fimDoPeriodo || entrega.evidencias.length > 0
}

/**
 * Período da prestação de contas: termina na próxima prestação e começa no máximo seis meses antes,
 * sem passar do início do projeto. O servidor tem a mesma regra (PeriodoRelatorio); esta serve ao mock.
 */
export function periodoDoRelatorio(projeto: { inicio: DataISO; proximaPrestacaoContas: DataISO }): { inicio: DataISO; fim: DataISO } {
  const fim = projeto.proximaPrestacaoContas
  const seisMeses = adicionarMeses(fim, -6)
  return { inicio: seisMeses > projeto.inicio ? seisMeses : projeto.inicio, fim }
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

const PASSOS_DA_ENTREGA = ['Planejada', 'Em execução', 'Aguardando aprovação', 'Aprovada'] as const

/**
 * O ciclo da entrega como passos. A Devolvida volta ao passo Em execução, com o desvio escrito:
 * o ciclo não é estritamente linear.
 */
export function passosDaEntrega(estado: EstadoEntrega): Array<{ rotulo: string; estado: 'feito' | 'atual' | 'futuro'; desvio?: string }> {
  const concluida = estado === 'Aprovada'
  const atual = estado === 'Devolvida' ? 1 : PASSOS_DA_ENTREGA.indexOf(estado)
  return PASSOS_DA_ENTREGA.map((rotulo, i) => ({
    rotulo,
    estado: concluida || i < atual ? 'feito' : i === atual ? 'atual' : 'futuro',
    desvio: i === atual && estado === 'Devolvida' ? 'Devolvida pela empresa. Volta para Em execução até um novo envio.' : undefined,
  }))
}

/**
 * O selo da entrega já diz o atraso? (regra de `SeloEntrega`: atrasada vence o estado, menos em
 * Aguardando aprovação). Quando diz, o prazo mostra só a data, para o atraso não aparecer duas vezes.
 */
export function atrasoNoSelo(entrega: Pick<Entrega, 'estado' | 'prazo'>, hoje: DataISO): boolean {
  return estaAtrasada(entrega, hoje) && entrega.estado !== 'Aguardando aprovação'
}

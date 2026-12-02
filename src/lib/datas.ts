import type { DataISO } from '@/domain/tipos'

/**
 * Data de referência da demonstração. Fica fixa para que "vence em 61 dias"
 * seja o mesmo em toda apresentação. Troque por `new Date()` no MVP.
 */
export const HOJE_DEMO: DataISO = '2026-12-01'

const MS_DIA = 86_400_000

function paraUTC(iso: DataISO): number {
  const [a = 0, m = 1, d = 1] = iso.split('-').map(Number)
  return Date.UTC(a, m - 1, d)
}

/** Dias de `de` até `ate`. Positivo quando `ate` é depois de `de`. */
export function diasEntre(de: DataISO, ate: DataISO): number {
  return Math.round((paraUTC(ate) - paraUTC(de)) / MS_DIA)
}

/** 2027-01-31 vira 31/01/2027. */
export function formatarData(iso: DataISO): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

function plural(n: number, singular: string, pluralForma: string): string {
  return `${n} ${n === 1 ? singular : pluralForma}`
}

/** "vence em 6 dias", "vence hoje", "atrasada há 3 dias". */
export function prazoRelativo(prazo: DataISO, hoje: DataISO = HOJE_DEMO, atrasoRotulo = 'atrasada'): string {
  const dias = diasEntre(hoje, prazo)
  if (dias === 0) return 'vence hoje'
  if (dias > 0) return `vence em ${plural(dias, 'dia', 'dias')}`
  return `${atrasoRotulo} há ${plural(-dias, 'dia', 'dias')}`
}

/** Soma meses a uma data, sem passar do último dia do mês de destino. */
export function adicionarMeses(iso: DataISO, meses: number): DataISO {
  const [a = 0, m = 1, d = 1] = iso.split('-').map(Number)
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1))
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate()
  alvo.setUTCDate(Math.min(d, ultimo))
  return alvo.toISOString().slice(0, 10)
}

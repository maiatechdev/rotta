import { PESSOAS } from '@/mocks/dados'

/** Nome completo de uma pessoa pelo id. No MVP isto vem da API junto com a entrega. */
export function nomeDe(id: string): string {
  return PESSOAS.find((p) => p.id === id)?.nome ?? id
}

export function primeiroNome(id: string): string {
  return nomeDe(id).split(' ')[0] ?? id
}

/** Iniciais para o avatar: primeira letra do primeiro e do segundo nome. */
export function iniciais(nome: string): string {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
}

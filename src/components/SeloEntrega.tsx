import { atrasoNoSelo, estaAtrasada } from '@/domain/estados'
import type { DataISO, EstadoEntrega } from '@/domain/tipos'
import { prazoRelativo } from '@/lib/datas'
import { SeloEstado } from './SeloEstado'
import { useHoje } from '@/features/sessao/sessao'

interface Props {
  entrega: { estado: EstadoEntrega; prazo: DataISO }
  /** `relativo`: "Atrasada há 4 dias". `simples`: só "Atrasada" (documento impresso). */
  rotuloAtraso?: 'relativo' | 'simples'
  /** Mostra apenas o atraso, quando o estado já está dito pela coluna (quadro por estado). */
  soAtraso?: boolean
}

/**
 * O estado de uma entrega em um selo só. Esta é a única regra de selo de entrega do produto.
 * Regra (curadoria de 03/12/2026): atrasada vence o estado, menos quando a entrega já espera a
 * aprovação da empresa, porque aí a próxima ação é de outra pessoa. O prazo fica escrito ao lado.
 */
export function SeloEntrega({ entrega, rotuloAtraso = 'relativo', soAtraso = false }: Props) {
  const hoje = useHoje()
  const atrasada = estaAtrasada(entrega, hoje)
  const seloAtraso = atrasada && (
    <SeloEstado estado="Atrasada" rotulo={rotuloAtraso === 'relativo' ? prazoRelativo(entrega.prazo, hoje, 'Atrasada') : undefined} />
  )
  if (soAtraso) return seloAtraso || null
  if (seloAtraso && atrasoNoSelo(entrega, hoje)) return seloAtraso
  return <SeloEstado estado={entrega.estado} />
}

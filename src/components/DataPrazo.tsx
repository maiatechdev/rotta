import type { DataISO } from '@/domain/tipos'
import { cn } from '@/lib/cn'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  data: DataISO
  /** Mostra o prazo relativo ("vence em 6 dias", "atrasada há 3 dias"). */
  relativo?: boolean
  /** Palavra usada quando o prazo passou: "atrasada" (entrega) ou "venceu". */
  rotuloAtraso?: string
  /** Entrega aprovada: o relativo vira "concluída". */
  concluida?: boolean
  /** `forte` destaca a data (listas de trabalho); `normal` para tabelas e cabeçalhos. */
  peso?: 'forte' | 'normal'
  /** Tudo numa linha: "Prazo: 11/12/2026 (vence em 10 dias)". */
  emLinha?: boolean
  prefixo?: string
}

/** Data de prazo no formato 15/01/2027, com o prazo relativo quando ajuda. */
export function DataPrazo({ data, relativo = true, rotuloAtraso = 'atrasada', concluida = false, peso = 'forte', emLinha = false, prefixo }: Props) {
  const classeData = cn('numeros', peso === 'normal' && 'font-normal')
  const textoRelativo = concluida ? 'concluída' : prazoRelativo(data, HOJE_DEMO, rotuloAtraso)
  if (emLinha) {
    return (
      <span className={classeData}>
        {prefixo}
        {formatarData(data)}
        {relativo && ` (${textoRelativo})`}
      </span>
    )
  }
  return (
    <>
      <span className={classeData}>{formatarData(data)}</span>
      {relativo && <TextoSecundario>{textoRelativo}</TextoSecundario>}
    </>
  )
}

import type { DataISO } from '@/domain/tipos'
import { cn } from '@/lib/cn'
import { formatarData, prazoRelativo } from '@/lib/datas'
import { TextoSecundario } from './TextoSecundario'
import { useHoje } from '@/features/sessao/sessao'

interface Props {
  data: DataISO
  /** Mostra o prazo relativo ("vence em 6 dias", "atrasada há 3 dias"). */
  relativo?: boolean
  /** Entrega aprovada: o relativo vira "concluída". */
  concluida?: boolean
  /** `forte` destaca a data (listas de trabalho); `normal` para tabelas e cabeçalhos. */
  peso?: 'forte' | 'normal'
  /** Tudo numa linha: "Prazo: 11/12/2026 (vence em 10 dias)". */
  emLinha?: boolean
  prefixo?: string
}

/** Data de prazo no formato 15/01/2027, com o prazo relativo quando ajuda. */
export function DataPrazo({ data, relativo = true, concluida = false, peso = 'forte', emLinha = false, prefixo }: Props) {
  const hoje = useHoje()
  const classeData = cn('numeros', peso === 'forte' && 'font-semibold')
  const textoRelativo = concluida ? 'concluída' : prazoRelativo(data, hoje, 'atrasada')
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

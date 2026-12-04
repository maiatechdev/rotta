import type { DataISO, EstadoEntrega } from '@/domain/tipos'
import { formatarData } from '@/lib/datas'
import { caminhoEntrega } from '@/lib/rotas'
import { Cartao } from './Cartao'
import { LinkTexto } from './LinkTexto'
import { SeloEntrega } from './SeloEntrega'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  entrega: { id: string; projetoId: string; titulo: string; estado: EstadoEntrega; prazo: DataISO }
  responsavel: string
}

/** Entrega no quadro por estado: a coluna já diz o estado, o cartão só sinaliza o atraso. */
export function CartaoEntrega({ entrega, responsavel }: Props) {
  return (
    <Cartao className="flex flex-col gap-2 p-3">
      <LinkTexto to={caminhoEntrega(entrega)} forte className="text-[14px] leading-5">
        {entrega.titulo}
      </LinkTexto>
      <TextoSecundario as="span">
        {responsavel} · {formatarData(entrega.prazo)}
      </TextoSecundario>
      <SeloEntrega entrega={entrega} soAtraso />
    </Cartao>
  )
}

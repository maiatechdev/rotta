import { formatarData } from '@/lib/datas'
import { LinkTexto } from './LinkTexto'
import { ItemLista } from './Lista'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  texto: string
  data: string
  /** Para onde o evento leva, quando ele é sobre uma entrega. */
  para?: string
}

/** Um evento da atividade recente: o que aconteceu e quando. Sem ícone: quando há entrega, o texto é o link. */
export function ItemAtividade({ texto, data, para }: Props) {
  return (
    <ItemLista>
      {para ? (
        <LinkTexto to={para} tom="herdado">
          {texto}
        </LinkTexto>
      ) : (
        <div>{texto}</div>
      )}
      <TextoSecundario numeros>
        <time dateTime={data}>{formatarData(data)}</time>
      </TextoSecundario>
    </ItemLista>
  )
}

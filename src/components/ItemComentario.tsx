import { formatarData } from '@/lib/datas'
import { ItemLista } from './Lista'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  autor: string
  data: string
  texto: string
}

/** Um comentário da conversa da entrega: autor e data acima, texto abaixo. */
export function ItemComentario({ autor, data, texto }: Props) {
  return (
    <ItemLista>
      <TextoSecundario as="p" tamanho="pequeno">
        <span className="font-semibold text-ink">{autor}</span> · {formatarData(data)}
      </TextoSecundario>
      <p className="m-0">{texto}</p>
    </ItemLista>
  )
}

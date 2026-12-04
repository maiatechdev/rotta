import { formatarData } from '@/lib/datas'
import { ChevronRight } from 'lucide-react'
import { LinkTexto } from './LinkTexto'
import { ItemLista } from './Lista'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  texto: string
  data: string
  /** Para onde o evento leva, quando ele é sobre uma entrega. */
  para?: string
}

/** Um evento da atividade recente: o que aconteceu e quando. */
export function ItemAtividade({ texto, data, para }: Props) {
  return (
    <ItemLista disposicao="icone">
      <ChevronRight aria-hidden size={16} strokeWidth={2} className="mt-1 shrink-0 text-muted" />
      <div>
        {para ? (
          <LinkTexto to={para} tom="herdado">
            {texto}
          </LinkTexto>
        ) : (
          texto
        )}
        <TextoSecundario numeros>
          <time dateTime={data}>{formatarData(data)}</time>
        </TextoSecundario>
      </div>
    </ItemLista>
  )
}

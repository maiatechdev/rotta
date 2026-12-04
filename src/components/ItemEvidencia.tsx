import type { Evidencia } from '@/domain/tipos'
import { formatarData } from '@/lib/datas'
import { formatarTamanho } from '@/lib/formato'
import { FileText } from 'lucide-react'
import { Botao } from './Botao'
import { ItemLista } from './Lista'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  evidencia: Evidencia
  /** Quem enviou, já resolvido para exibição. */
  autor: string
  onAbrir: (gatilho: HTMLElement) => void
}

/** Um arquivo de evidência numa lista: nome, tamanho, descrição, quem enviou e a ação de abrir. */
export function ItemEvidencia({ evidencia, autor, onAbrir }: Props) {
  return (
    <ItemLista disposicao="icone">
      <FileText aria-hidden size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted" />
      <div className="min-w-0">
        <div className="font-semibold">
          {evidencia.nomeArquivo}{' '}
          <TextoSecundario as="span" tamanho="pequeno" numeros>
            {formatarTamanho(evidencia.tamanhoKb)}
          </TextoSecundario>
        </div>
        {evidencia.descricao && <p className="m-0">{evidencia.descricao}</p>}
        <TextoSecundario as="p" tamanho="pequeno">
          Enviada por {autor} em {formatarData(evidencia.enviadaEm)}
        </TextoSecundario>
        <Botao variante="texto" className="-ml-2" aria-label={`Abrir ${evidencia.nomeArquivo}`} onClick={(e) => onAbrir(e.currentTarget)}>
          Abrir arquivo
        </Botao>
      </div>
    </ItemLista>
  )
}

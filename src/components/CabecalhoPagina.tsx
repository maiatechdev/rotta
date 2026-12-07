import type { ReactNode } from 'react'
import { TituloPagina } from './TituloPagina'

interface Props {
  titulo: string
  descricao?: ReactNode
  acoes?: ReactNode
}

export function CabecalhoPagina({ titulo, descricao, acoes }: Props) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <TituloPagina>{titulo}</TituloPagina>
        {descricao && <p className="mt-1 text-muted">{descricao}</p>}
      </div>
      {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
    </header>
  )
}

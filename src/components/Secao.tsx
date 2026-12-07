import type { ReactNode } from 'react'
import { TituloSecao } from './TituloSecao'

interface Props {
  id: string
  titulo: string
  children: ReactNode
  contagem?: number
  acoes?: ReactNode
}

/** Bloco de conteúdo com título, separado dos outros por espaço, sem caixa em volta. */
export function Secao({ id, titulo, children, contagem, acoes }: Props) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <TituloSecao id={id} contagem={contagem} acoes={acoes}>
        {titulo}
      </TituloSecao>
      {children}
    </section>
  )
}

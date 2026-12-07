import type { ReactNode } from 'react'

interface PropsTitulo {
  id: string
  valor: number
  /** O que o número conta: "entregas para fazer agora". */
  children: ReactNode
}

/** Título de seção que começa por uma contagem: "2 entregas para fazer agora". */
export function TituloNumerico({ id, valor, children }: PropsTitulo) {
  return (
    <h2 id={id} className="mb-3 flex items-end gap-3 text-subtitulo font-medium">
      <span className="numero-display text-[56px] text-apoio">{valor}</span>
      <span className="pb-1">{children}</span>
    </h2>
  )
}

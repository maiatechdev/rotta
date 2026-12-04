import type { ReactNode } from 'react'

/** O h1 de uma página. Usado por `CabecalhoPagina` e pela tela de entrada, que não tem cabeçalho. */
export function TituloPagina({ children }: { children: ReactNode }) {
  return <h1 className="text-titulo leading-9">{children}</h1>
}

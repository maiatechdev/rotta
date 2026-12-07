import type { ReactNode } from 'react'

interface Props {
  rotulo: string
  children: ReactNode
}

/**
 * Coluna lateral de uma tela de detalhe (estado e ações), separada do conteúdo por uma linha fina,
 * sem cartões. Abaixo de 1024 px ela vem primeiro, para a ação não ficar no fim da página.
 */
export function ColunaLateral({ rotulo, children }: Props) {
  return (
    <aside aria-label={rotulo} className="flex flex-col gap-6 self-start max-lg:order-first max-lg:border-b max-lg:border-line max-lg:pb-6 lg:border-l lg:border-line lg:pl-6">
      {children}
    </aside>
  )
}

import type { ReactNode } from 'react'

interface Props {
  /** Texto do controle, com a contagem: "Aguardando aprovação ou para depois (10)". */
  resumo: string
  children: ReactNode
}

/** Conteúdo secundário escondido até a pessoa pedir. Usa `details`, que já funciona com teclado. */
export function Recolhivel({ resumo, children }: Props) {
  return (
    <details className="mt-3">
      <summary className="cursor-pointer py-1 font-semibold">{resumo}</summary>
      <div className="mt-2">{children}</div>
    </details>
  )
}

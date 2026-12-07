import type { ReactNode } from 'react'

/** Registro de quem aprovou, no relatório impresso: um traço acima do nome, como uma linha de assinatura. */
export function BlocoAssinatura({ children }: { children: ReactNode }) {
  return <div className="border-t border-line-strong pt-1">{children}</div>
}

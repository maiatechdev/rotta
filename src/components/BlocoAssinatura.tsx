import type { ReactNode } from 'react'

/**
 * Registro de quem aprovou, no relatório: "Aprovada por Carlos" e a data. Já teve um traço acima, como
 * linha de assinatura; numa célula estreita de tabela ele parecia solto, e saiu (#40).
 */
export function BlocoAssinatura({ children }: { children: ReactNode }) {
  return <div>{children}</div>
}

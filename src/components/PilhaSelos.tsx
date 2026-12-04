import type { ReactNode } from 'react'

/** Selos de um mesmo objeto, um abaixo do outro (situação de um projeto na lista). */
export function PilhaSelos({ children }: { children: ReactNode }) {
  return <span className="flex flex-col items-start gap-1">{children}</span>
}

import type { ReactNode } from 'react'

/** A página do relatório na tela: uma folha com margem, sempre clara (é a pré-visualização do papel). Na impressão, a folha some e fica só o conteúdo. */
export function FolhaDocumento({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <article
      aria-label={rotulo}
      data-tema="claro"
      className="mx-auto flex max-w-[920px] flex-col gap-6 rounded-md border border-line bg-raised p-8 text-ink print:max-w-none print:border-0 print:p-0"
    >
      {children}
    </article>
  )
}

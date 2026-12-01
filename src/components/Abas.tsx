import * as Tabs from '@radix-ui/react-tabs'
import type { ReactNode } from 'react'

export interface AbaDef {
  valor: string
  rotulo: string
  conteudo: ReactNode
}

interface Props {
  abas: AbaDef[]
  valor: string
  onChange: (valor: string) => void
  rotulo: string
}

/** Abas acessíveis por teclado (setas, Home, End). */
export function Abas({ abas, valor, onChange, rotulo }: Props) {
  return (
    <Tabs.Root value={valor} onValueChange={onChange}>
      <Tabs.List aria-label={rotulo} className="mb-6 flex gap-6 border-b border-line">
        {abas.map((aba) => (
          <Tabs.Trigger
            key={aba.valor}
            value={aba.valor}
            className="-mb-px border-b-2 border-transparent px-1 py-2 font-medium text-muted hover:text-ink data-[state=active]:border-apoio data-[state=active]:font-semibold data-[state=active]:text-ink"
          >
            {aba.rotulo}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {abas.map((aba) => (
        <Tabs.Content key={aba.valor} value={aba.valor} className="outline-offset-4">
          {aba.conteudo}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  )
}

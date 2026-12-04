import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

interface Item {
  termo: string
  valor: ReactNode
  /** Valor numérico ou data: algarismos tabulares. */
  numerico?: boolean
}

/** Pares de rótulo e valor, como um resumo antes de confirmar. */
export function ListaDefinicao({ itens }: { itens: Item[] }) {
  return (
    <dl className="m-0 grid grid-cols-[160px_minmax(0,1fr)] gap-x-4 gap-y-1 text-[14px] max-md:grid-cols-1">
      {itens.map((item) => (
        <div key={item.termo} className="contents">
          <dt className="text-muted">{item.termo}</dt>
          <dd className={cn('m-0', item.numerico && 'numeros font-normal')}>{item.valor}</dd>
        </div>
      ))}
    </dl>
  )
}

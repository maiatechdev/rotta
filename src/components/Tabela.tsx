import { cn } from '@/lib/cn'
import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { Cartao } from './Cartao'

/** Tabela densa dentro de um cartão. Rola na horizontal em telas estreitas. */
export function Tabela({ legenda, children }: { legenda: string; children: ReactNode }) {
  return (
    <Cartao className="overflow-x-auto" role="region" aria-label={legenda} tabIndex={0}>
      <table className="w-full border-collapse text-[14px] leading-5">
        <caption className="sr-only">{legenda}</caption>
        {children}
      </table>
    </Cartao>
  )
}

export function Cabeca({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr>{children}</tr>
    </thead>
  )
}

export function Th({ className, ...resto }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn('border-b border-line px-4 py-2 text-left text-xs font-semibold text-muted', className)}
      {...resto}
    />
  )
}

export function Linha({ className, ...resto }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('border-b border-line last:border-b-0', className)} {...resto} />
}

export function Td({ className, ...resto }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-4 py-3 align-top', className)} {...resto} />
}

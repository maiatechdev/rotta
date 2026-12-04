import { cn } from '@/lib/cn'
import { createContext, useContext, type HTMLAttributes, type ReactNode, type TdHTMLAttributes, type ThHTMLAttributes } from 'react'
import { Cartao } from './Cartao'

type Variante = 'padrao' | 'documento'
const VarianteDaTabela = createContext<Variante>('padrao')

interface Props {
  legenda: string
  children: ReactNode
  /**
   * `padrao`: tabela de trabalho, densa, dentro de um cartão. `documento`: tabela do relatório
   * impresso, sem cartão, com larguras fixas por coluna.
   */
  variante?: Variante
  /** Larguras das colunas na variante documento, por exemplo `['24%', '11%']`. */
  larguras?: string[]
  /** Nome da região rolável, quando diferente da legenda. */
  rotuloRegiao?: string
}

/** Tabela com legenda para leitor de tela. Rola na horizontal em telas estreitas. */
export function Tabela({ legenda, children, variante = 'padrao', larguras, rotuloRegiao }: Props) {
  if (variante === 'documento') {
    return (
      <VarianteDaTabela.Provider value="documento">
        <div className="overflow-x-auto print:overflow-visible" role="region" aria-label={rotuloRegiao ?? legenda} tabIndex={0}>
          <table className="w-full min-w-[840px] table-fixed border-collapse text-pequeno leading-5 print:min-w-0">
            <caption className="sr-only">{legenda}</caption>
            {larguras && (
              <colgroup>
                {larguras.map((largura, i) => (
                  <col key={i} style={{ width: largura }} />
                ))}
              </colgroup>
            )}
            {children}
          </table>
        </div>
      </VarianteDaTabela.Provider>
    )
  }
  return (
    <Cartao className="overflow-x-auto" role="region" aria-label={rotuloRegiao ?? legenda} tabIndex={0}>
      <table className="w-full border-collapse text-[14px] leading-5">
        <caption className="sr-only">{legenda}</caption>
        {children}
      </table>
    </Cartao>
  )
}

export function Cabeca({ children }: { children: ReactNode }) {
  const variante = useContext(VarianteDaTabela)
  return (
    <thead>
      <tr className={cn(variante === 'documento' && 'border-b border-line-strong')}>{children}</tr>
    </thead>
  )
}

export function Th({ className, ...resto }: ThHTMLAttributes<HTMLTableCellElement>) {
  const variante = useContext(VarianteDaTabela)
  return (
    <th
      scope="col"
      className={cn(
        'text-left text-xs font-semibold text-muted',
        variante === 'documento' ? 'py-1.5 pr-3' : 'border-b border-line px-4 py-2',
        className,
      )}
      {...resto}
    />
  )
}

export function Linha({ className, ...resto }: HTMLAttributes<HTMLTableRowElement>) {
  const variante = useContext(VarianteDaTabela)
  return (
    <tr
      className={cn('border-b border-line', variante === 'documento' ? 'break-inside-avoid align-top' : 'last:border-b-0', className)}
      {...resto}
    />
  )
}

interface PropsTd extends TdHTMLAttributes<HTMLTableCellElement> {
  /** Nome do item da linha, em semibold. */
  forte?: boolean
  /** Número ou data: algarismos tabulares. */
  numerico?: boolean
  /** Não quebra a linha (datas, selos, botões). */
  semQuebra?: boolean
}

export function Td({ forte, numerico, semQuebra, className, ...resto }: PropsTd) {
  const variante = useContext(VarianteDaTabela)
  return (
    <td
      className={cn(
        variante === 'documento' ? 'py-2 pr-3' : 'px-4 py-3 align-top',
        forte && 'font-semibold',
        numerico && 'numeros font-normal',
        semQuebra && 'whitespace-nowrap',
        className,
      )}
      {...resto}
    />
  )
}

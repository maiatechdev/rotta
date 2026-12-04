import { cn } from '@/lib/cn'
import type { ComponentProps } from 'react'

type Variante = 'primario' | 'secundario' | 'perigo' | 'texto' | 'painel'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-corpo font-semibold ' +
  'transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-apoio text-on-apoio hover:brightness-110',
  secundario: 'border border-line-strong bg-raised text-ink hover:bg-surface',
  perigo: 'border border-atrasado bg-raised text-atrasado hover:bg-surface',
  texto: 'px-2 text-apoio hover:underline',
  /** Contorno claro sobre o painel escuro. */
  painel: 'border border-on-painel text-on-painel hover:bg-on-painel/10',
}

/** Classes do botão, para aplicar também em `<Link>`. */
export function classesBotao(variante: Variante = 'secundario', extra?: string): string {
  return cn(BASE, VARIANTES[variante], extra)
}

// `ComponentProps` inclui `ref`, usado para devolver o foco a quem abriu um painel.
interface Props extends ComponentProps<'button'> {
  variante?: Variante
}

export function Botao({ variante = 'secundario', className, type = 'button', ...resto }: Props) {
  return <button type={type} className={classesBotao(variante, className)} {...resto} />
}

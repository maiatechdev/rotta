import { cn } from '@/lib/cn'
import { Link, type LinkProps } from 'react-router-dom'

interface Props extends LinkProps {
  /** Peso semibold, para o nome de um item numa lista ou tabela. */
  forte?: boolean
  /** `apoio`: azul de link. `herdado`: a cor do texto ao redor (atividade, histórico). */
  tom?: 'apoio' | 'herdado'
  /** Sublinhado sempre, para links dentro de frase sobre fundo escuro. */
  sublinhado?: boolean
}

/**
 * Link de navegação em texto. A altura mínima de 24 px atende ao alvo de toque (WCAG 2.5.8)
 * sem mudar o desenho da linha.
 */
export function LinkTexto({ forte = false, tom = 'apoio', sublinhado = false, className, ...resto }: Props) {
  return (
    <Link
      className={cn(
        'inline-block py-[3px]',
        sublinhado ? 'underline' : 'hover:underline',
        forte && 'font-semibold',
        tom === 'apoio' && 'text-apoio',
        className,
      )}
      {...resto}
    />
  )
}

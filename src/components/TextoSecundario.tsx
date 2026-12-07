import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** `rotulo` (12 px) para a segunda linha de uma célula; `pequeno` (13 px) para notas; `corpo` para frases. */
  tamanho?: 'rotulo' | 'pequeno' | 'corpo'
  /** Algarismos tabulares, para datas e contagens. */
  numeros?: boolean
  as?: 'div' | 'p' | 'span'
  /** `atrasado` para um alerta curto em texto; `principal` quando a linha é dado, não comentário. */
  tom?: 'secundario' | 'principal' | 'atrasado'
  /** `fim` para um contador abaixo de um campo. */
  alinhar?: 'inicio' | 'fim'
  id?: string
  className?: string
}

const TAMANHOS = { rotulo: 'text-rotulo', pequeno: 'text-pequeno', corpo: '' }

const TONS = { secundario: 'text-muted', principal: 'text-ink', atrasado: 'text-atrasado' }

/** Texto de apoio em cor secundária: segunda linha de uma célula, data de um evento, nota de rodapé. */

export function TextoSecundario({ children, tamanho = 'rotulo', numeros = false, as: Elemento = 'div', tom = 'secundario', alinhar = 'inicio', id, className }: Props) {
  return (
    <Elemento id={id} className={cn(TAMANHOS[tamanho], TONS[tom], 'font-normal', numeros && 'numeros', numeros && tom === 'principal' && 'font-semibold', alinhar === 'fim' && 'text-right', className)}>
      {children}
    </Elemento>
  )
}

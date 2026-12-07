import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * A escala de tipografia do produto (`--text-*` em `index.css`). Sem isto, o tailwind-merge lê
 * `text-rotulo` como cor e o apaga quando a mesma lista tem `text-apoio`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: { text: ['rotulo', 'pequeno', 'corpo', 'subtitulo', 'titulo', 'display'] },
  },
})

/** Junta classes e resolve conflitos do Tailwind: a última vence (`justify-center` e `justify-between`). */
export function cn(...entradas: ClassValue[]): string {
  return twMerge(clsx(entradas))
}

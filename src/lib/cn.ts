import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Junta classes e resolve conflitos do Tailwind: a última vence (`justify-center` e `justify-between`). */
export function cn(...entradas: ClassValue[]): string {
  return twMerge(clsx(entradas))
}

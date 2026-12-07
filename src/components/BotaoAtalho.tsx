import type { ComponentProps } from 'react'
import { classesBotao } from './Botao'

interface Props extends Omit<ComponentProps<'button'>, 'children'> {
  /** O que o atalho faz: "Entrar como Rafael". */
  acao: string
  /** Detalhe à direita: o cargo da persona. */
  detalhe: string
}

/** Atalho em lista: a ação à esquerda, sem quebrar, e o detalhe à direita. Se faltar espaço, quebra alinhado à esquerda. */
export function BotaoAtalho({ acao, detalhe, className, ...resto }: Props) {
  return (
    <button type="button" className={classesBotao('secundario', `w-full flex-wrap justify-between gap-x-4 gap-y-0 text-left ${className ?? ''}`)} {...resto}>
      <span className="whitespace-nowrap">{acao}</span>
      <span className="text-pequeno font-normal text-muted">{detalhe}</span>
    </button>
  )
}

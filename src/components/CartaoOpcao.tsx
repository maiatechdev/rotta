import type { ComponentProps, ReactNode } from 'react'

interface Props extends Omit<ComponentProps<'input'>, 'type' | 'children'> {
  titulo: string
  descricao: string
  /** Desenho ou detalhe extra da opção. */
  children?: ReactNode
}

/** Opção de escolha única em cartão, com o rádio nativo dentro (teclado e leitor de tela de graça). */
export function CartaoOpcao({ titulo, descricao, children, ...input }: Props) {
  return (
    <label className="flex cursor-pointer flex-col gap-2 rounded-md border border-line-strong bg-raised p-4 has-[:checked]:border-apoio has-[:checked]:outline has-[:checked]:outline-2 has-[:checked]:outline-apoio has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2">
      <span className="flex items-center gap-2 text-[17px] font-semibold">
        <input type="radio" className="size-4 accent-[var(--azul-apoio)]" {...input} />
        {titulo}
      </span>
      <span className="text-muted">{descricao}</span>
      {children}
    </label>
  )
}

import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  id?: string
  /** `alert` quando o erro aparece depois de uma ação (envio, login); sem papel quando já está ligado a um campo. */
  anunciar?: boolean
}

/** Mensagem de erro em texto: diz o problema e o que fazer. */
export function MensagemErro({ children, id, anunciar = false }: Props) {
  return (
    <p id={id} role={anunciar ? 'alert' : undefined} className="m-0 text-pequeno text-atrasado">
      {children}
    </p>
  )
}

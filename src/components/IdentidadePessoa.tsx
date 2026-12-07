import { Avatar } from './Avatar'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  nome: string
  organizacao: 'instituto' | 'empresa'
  /** Segunda linha: cargo, e-mail. */
  detalhe?: string
  /** Marca "(você)" ao lado do nome de quem está logado. */
  voce?: boolean
}

/** Pessoa numa lista: avatar, nome e uma linha de detalhe. */
export function IdentidadePessoa({ nome, organizacao, detalhe, voce = false }: Props) {
  return (
    <div className="flex items-center gap-3">
      <Avatar nome={nome} organizacao={organizacao} />
      <div>
        <span className="font-semibold">{nome}</span>
        {voce && (
          <TextoSecundario as="span" tamanho="corpo">
            {' '}
            (você)
          </TextoSecundario>
        )}
        {detalhe && <TextoSecundario>{detalhe}</TextoSecundario>}
      </div>
    </div>
  )
}

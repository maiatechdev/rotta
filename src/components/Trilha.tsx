import { Fragment } from 'react'
import { Link } from 'react-router-dom'

interface Item {
  rotulo: string
  /** Sem `para`, o item é a página atual e fica como texto. */
  para?: string
}

/** Onde a pessoa está: "Projetos / Sistema de diagnóstico de baterias". */
export function Trilha({ itens }: { itens: Item[] }) {
  return (
    <nav aria-label="Onde você está" className="mb-2 text-pequeno text-muted">
      {itens.map((item, i) => (
        <Fragment key={item.rotulo}>
          {i > 0 && ' / '}
          {item.para ? (
            <Link to={item.para} className="hover:underline">
              {item.rotulo}
            </Link>
          ) : (
            item.rotulo
          )}
        </Fragment>
      ))}
    </nav>
  )
}

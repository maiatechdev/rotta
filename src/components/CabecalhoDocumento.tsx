import logoPositivo from '@/assets/brand/rotta-logo-positivo.webp'
import type { ReactNode } from 'react'

interface Props {
  /** Linha acima do título: instituição e destino do documento. */
  origem: string
  titulo: string
  /** Código do documento, no canto superior direito. */
  codigo: string
  geradoEm: string
  /** Linha de dados abaixo do título. */
  dados: ReactNode
}

/** Cabeçalho do relatório impresso: logo, código, data de geração, título e dados do projeto. */
export function CabecalhoDocumento({ origem, titulo, codigo, geradoEm, dados }: Props) {
  return (
    <header className="border-b-2 border-ink pb-5">
      <div className="mb-5 flex items-start justify-between gap-4">
        <img src={logoPositivo} alt="Rotta" className="h-10 w-auto" />
        <dl className="m-0 text-right text-pequeno leading-5">
          <dt className="sr-only">Código do projeto</dt>
          <dd className="numeros m-0 font-semibold">{codigo}</dd>
          <dt className="sr-only">Gerado em</dt>
          <dd className="m-0 text-muted">
            Gerado em <span className="numeros font-normal">{geradoEm}</span>
          </dd>
        </dl>
      </div>
      <p className="m-0 text-pequeno text-muted">{origem}</p>
      <h1 className="mt-1 text-titulo leading-9">{titulo}</h1>
      <p className="m-0 mt-2">{dados}</p>
    </header>
  )
}

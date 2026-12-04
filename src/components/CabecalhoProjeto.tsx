import type { ProjetoDetalhe } from '@/domain/tipos'
import { formatarData } from '@/lib/datas'
import type { ReactNode } from 'react'
import { EscalaTRL } from './EscalaTRL'
import { PainelEscuro } from './PainelEscuro'

interface Props {
  projeto: ProjetoDetalhe
  /** Ações da página do projeto (relatório do período). */
  acoes?: ReactNode
}

/** Cabeçalho da página do projeto: nome, financiador, empresa, período, TRL e participantes. */
export function CabecalhoProjeto({ projeto, acoes }: Props) {
  return (
    <PainelEscuro aria-labelledby="titulo-projeto" className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-[720px]">
          <h1 id="titulo-projeto" className="text-[32px] leading-10">
            {projeto.nome}
          </h1>
          <p className="m-0 mt-2 text-on-painel-muted">
            {projeto.financiador} · {projeto.empresaNome} ·{' '}
            <span className="numeros font-normal">
              {formatarData(projeto.inicio)} a {formatarData(projeto.fim)}
            </span>
          </p>
          <div className="mt-4">
            <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} tom="painel" />
          </div>
          <p className="m-0 mt-4 text-pequeno text-on-painel-muted">
            Participantes: {projeto.participantes.map((p) => p.nome.split(' ')[0]).join(', ')}
          </p>
        </div>
        {acoes}
      </div>
    </PainelEscuro>
  )
}

import type { Papel, ProjetoDetalhe } from '@/domain/tipos'
import { formatarData } from '@/lib/datas'
import type { ReactNode } from 'react'
import { EscalaTRL } from './EscalaTRL'
import { GrupoAvatares } from './GrupoAvatares'
import { TextoSecundario } from './TextoSecundario'
import { TituloPagina } from './TituloPagina'

interface Props {
  projeto: ProjetoDetalhe
  /** Ações da página do projeto (relatório do período). */
  acoes?: ReactNode
}

const ROTULO_PAPEL: Record<Papel, string> = {
  GestorPMO: 'Gestora do PMO',
  Pesquisador: 'Pesquisador',
  RepresentanteEmpresa: 'Empresa parceira',
}

/**
 * Cabeçalho da página do projeto, claro e compacto: título, uma linha de dados e, na mesma faixa,
 * TRL e participantes. A linha do tempo de marcos, logo abaixo, é a protagonista da página.
 */
export function CabecalhoProjeto({ projeto, acoes }: Props) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-4">
      <div className="min-w-0 max-w-[720px]">
        <TituloPagina>{projeto.nome}</TituloPagina>
        <TextoSecundario as="p" tamanho="corpo" className="mt-1">
          {projeto.financiador} · {projeto.empresaNome} ·{' '}
          {formatarData(projeto.inicio)} a {formatarData(projeto.fim)}
        </TextoSecundario>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} />
        <GrupoAvatares
          rotulo="Participantes do projeto"
          pessoas={projeto.participantes.map((p) => ({ id: p.id, nome: p.nome, papel: p.papel, rotuloPapel: ROTULO_PAPEL[p.papel] }))}
        />
        {acoes}
      </div>
    </header>
  )
}

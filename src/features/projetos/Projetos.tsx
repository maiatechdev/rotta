import { Botao, classesBotao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { EscalaTRL } from '@/components/EscalaTRL'
import { PorConsulta } from '@/components/EstadoTela'
import { SegmentosChevron } from '@/components/SegmentosChevron'
import { Selecao } from '@/components/Selecao'
import { SeloEstado } from '@/components/SeloEstado'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { estaAtrasada } from '@/domain/estados'
import type { Financiador, ProjetoResumo, StatusProjeto } from '@/domain/tipos'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useMinhasEntregas, useProjetos } from './consultas'

const FINANCIADORES: readonly Financiador[] = ['EMBRAPII', 'ANP', 'Genérico']
const STATUS: readonly StatusProjeto[] = ['Planejado', 'Em execução', 'Concluindo', 'Concluído']

function valorValido<T extends string>(opcoes: readonly T[], valor: string | null): T | undefined {
  return opcoes.find((o) => o === valor)
}

function Prazo({ projeto }: { projeto: ProjetoResumo }) {
  if (!projeto.proximoPrazo) return <span className="text-muted">Sem prazo aberto</span>
  return (
    <>
      <span className="numeros">{formatarData(projeto.proximoPrazo)}</span>
      <div className="text-xs text-muted">{prazoRelativo(projeto.proximoPrazo)}</div>
    </>
  )
}

function LinhaProjeto({ projeto, daEmpresa }: { projeto: ProjetoResumo; daEmpresa: boolean }) {
  const atrasadas = projeto.entregasAtrasadas
  const aguardando = projeto.aguardandoAprovacao
  return (
    <Linha>
      <Td className="min-w-52">
        <Link to={`/projetos/${projeto.id}`} className="font-semibold">
          {projeto.nome}
        </Link>
        <div className="text-xs text-muted">{projeto.empresaNome}</div>
      </Td>
      <Td>{projeto.financiador}</Td>
      <Td className="whitespace-nowrap">
        <SeloEstado estado={projeto.status} />
        {aguardando > 0 && (
          <div className="mt-1">
            <SeloEstado estado="Aguardando aprovação" rotulo={daEmpresa ? `${aguardando} aguardando sua aprovação` : `${aguardando} aguardando aprovação`} />
          </div>
        )}
        {atrasadas > 0 && (
          <div className="mt-1">
            <SeloEstado estado="Atrasada" rotulo={`${atrasadas} ${atrasadas === 1 ? 'entrega atrasada' : 'entregas atrasadas'}`} />
          </div>
        )}
      </Td>
      <Td className="whitespace-nowrap">
        <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} />
      </Td>
      <Td className="min-w-36">
        <div className="numeros mb-1 text-xs">
          {projeto.marcosConcluidos} de {projeto.totalMarcos} marcos
        </div>
        <SegmentosChevron valor={projeto.marcosConcluidos} total={projeto.totalMarcos} rotulo={`Marcos concluídos em ${projeto.nome}`} />
      </Td>
      <Td className="whitespace-nowrap">
        <Prazo projeto={projeto} />
      </Td>
    </Linha>
  )
}

const DESCRICAO_POR_PAPEL = {
  GestorPMO: 'Todos os projetos do instituto.',
  Pesquisador: 'Projetos em que você participa.',
  RepresentanteEmpresa: 'Projetos que a sua empresa contratou.',
} as const

/** Home do pesquisador: o que é dele para entregar, das mais urgentes às menos. */
function SuasEntregas() {
  const consulta = useMinhasEntregas(true)
  if (consulta.isPending || consulta.isError) return null
  const entregas = consulta.data.slice(0, 5)
  return (
    <section aria-labelledby="suas-entregas" className="mb-8">
      <h2 id="suas-entregas" className="mb-2 text-xl font-medium">
        Suas entregas <span className="numeros text-muted">({consulta.data.length})</span>
      </h2>
      {entregas.length === 0 ? (
        <p className="m-0 text-muted">Nenhuma entrega aberta com você. Quando uma for atribuída, ela aparece aqui.</p>
      ) : (
        <Tabela legenda="Entregas abertas com você">
          <Cabeca>
            <Th>Entrega</Th>
            <Th>Estado</Th>
            <Th>Prazo</Th>
          </Cabeca>
          <tbody>
            {entregas.map((e) => (
              <Linha key={e.id}>
                <Td>
                  <Link to={`/projetos/${e.projetoId}/entregas/${e.id}`} className="inline-block py-[3px] font-semibold">
                    {e.titulo}
                  </Link>
                  <div className="text-xs text-muted">{e.projetoNome}</div>
                </Td>
                <Td className="whitespace-nowrap">
                  <SeloEstado estado={e.estado} />
                  {estaAtrasada(e, HOJE_DEMO) && (
                    <div className="mt-1">
                      <SeloEstado estado="Atrasada" rotulo={prazoRelativo(e.prazo, HOJE_DEMO, 'Atrasada')} />
                    </div>
                  )}
                </Td>
                <Td className="whitespace-nowrap">
                  <span className="numeros">{formatarData(e.prazo)}</span>
                  <div className="text-xs text-muted">{prazoRelativo(e.prazo)}</div>
                </Td>
              </Linha>
            ))}
          </tbody>
        </Tabela>
      )}
      {consulta.data.length > entregas.length && (
        <p className="mb-0 mt-2 text-[13px] text-muted">
          Mostrando as {entregas.length} mais urgentes de {consulta.data.length}.
        </p>
      )}
    </section>
  )
}

export function Projetos() {
  const { usuario } = useSessao()
  const [busca, setBusca] = useSearchParams()
  const criado = (useLocation().state as { criado?: string } | null)?.criado
  const financiador = valorValido(FINANCIADORES, busca.get('financiador'))
  const status = valorValido(STATUS, busca.get('status'))
  const consulta = useProjetos({ financiador, status })
  const filtrado = Boolean(financiador || status)
  const ehGestora = usuario?.papel === 'GestorPMO'

  const mudar = (chave: 'financiador' | 'status') => (valor: string) => {
    const proxima = new URLSearchParams(busca)
    if (valor) proxima.set(chave, valor)
    else proxima.delete(chave)
    setBusca(proxima, { replace: true })
  }
  const limpar = () => setBusca({}, { replace: true })

  const novoProjeto = (
    <Link to="/projetos/novo" className={classesBotao('primario')}>
      Novo projeto
    </Link>
  )

  return (
    <>
      <CabecalhoPagina
        titulo="Projetos"
        descricao={usuario ? DESCRICAO_POR_PAPEL[usuario.papel] : undefined}
        acoes={ehGestora ? novoProjeto : undefined}
      />

      {criado && (
        <p role="status" className="mb-4 rounded-md border border-aprovado px-4 py-2 text-aprovado">
          Projeto "{criado}" criado. O convite foi enviado à empresa parceira.
        </p>
      )}

      {usuario?.papel === 'Pesquisador' && (
        <>
          <SuasEntregas />
          <h2 className="mb-3 text-xl font-medium">Seus projetos</h2>
        </>
      )}

      <form aria-label="Filtros da lista" onSubmit={(e) => e.preventDefault()} className="mb-4 flex flex-wrap items-end gap-4">
        <Selecao rotulo="Financiador" todos="Todos os financiadores" opcoes={FINANCIADORES} valor={financiador ?? ''} aoMudar={mudar('financiador')} />
        <Selecao rotulo="Status" todos="Todos os status" opcoes={STATUS} valor={status ?? ''} aoMudar={mudar('status')} />
        {filtrado && (
          <Botao variante="texto" onClick={limpar}>
            Limpar filtros
          </Botao>
        )}
      </form>

      <PorConsulta
        recurso="os projetos"
        formatoCarregando="tabela"
        consulta={consulta}
        vazio={(projetos) => projetos.length === 0}
        estadoVazio={
          filtrado
            ? {
                titulo: 'Nenhum projeto com esses filtros',
                orientacao: 'Tente outro financiador ou status, ou limpe os filtros para ver todos os projetos.',
                acao: <Botao onClick={limpar}>Limpar filtros</Botao>,
              }
            : {
                titulo: 'Nenhum projeto ainda',
                orientacao: ehGestora
                  ? 'Crie o primeiro projeto a partir do modelo de um financiador e convide a empresa parceira.'
                  : 'Quando a gestora do PMO incluir você em um projeto, ele aparece aqui.',
                acao: ehGestora ? novoProjeto : undefined,
              }
        }
      >
        {(projetos) => (
          <>
            <p role="status" className="mb-2 text-[13px] text-muted">
              {projetos.length} {projetos.length === 1 ? 'projeto' : 'projetos'}
            </p>
            <Tabela legenda="Lista de projetos">
              <Cabeca>
                <Th>Projeto</Th>
                <Th>Financiador</Th>
                <Th>Status</Th>
                <Th>Maturidade (TRL)</Th>
                <Th>Marcos</Th>
                <Th>Próximo prazo</Th>
              </Cabeca>
              <tbody>
                {projetos.map((p) => (
                  <LinhaProjeto key={p.id} projeto={p} daEmpresa={usuario?.papel === 'RepresentanteEmpresa'} />
                ))}
              </tbody>
            </Tabela>
          </>
        )}
      </PorConsulta>
    </>
  )
}

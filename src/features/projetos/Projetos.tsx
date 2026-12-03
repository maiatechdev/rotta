import { Botao, classesBotao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { EscalaTRL } from '@/components/EscalaTRL'
import { PorConsulta } from '@/components/EstadoTela'
import { SegmentosChevron } from '@/components/SegmentosChevron'
import { Selecao } from '@/components/Selecao'
import { SeloEstado } from '@/components/SeloEstado'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { estaAtrasada } from '@/domain/estados'
import type { EntregaPessoal, Financiador, ProjetoResumo, StatusProjeto } from '@/domain/tipos'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import type { ReactNode } from 'react'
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
      <Td className="min-w-48">
        <Link to={`/projetos/${projeto.id}`} className="font-semibold">
          {projeto.nome}
        </Link>
        <div className="text-xs text-muted">
          {projeto.financiador} · {projeto.empresaNome}
        </div>
        <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} className="mt-2 lg:hidden" />
      </Td>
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
      <Td className="whitespace-nowrap max-lg:hidden">
        <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} />
      </Td>
      <Td className="min-w-28 max-lg:hidden">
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

function LinkDaEntrega({ entrega }: { entrega: EntregaPessoal }) {
  return (
    <>
      <Link to={`/projetos/${entrega.projetoId}/entregas/${entrega.id}`} className="inline-block py-[3px] font-semibold text-apoio hover:underline">
        {entrega.titulo}
      </Link>
      <div className="text-xs text-muted">{entrega.projetoNome}</div>
    </>
  )
}

function Situacao({ entrega }: { entrega: EntregaPessoal }) {
  return (
    <>
      <SeloEstado estado={entrega.estado} />
      {estaAtrasada(entrega, HOJE_DEMO) && (
        <div className="mt-1">
          <SeloEstado estado="Atrasada" rotulo={prazoRelativo(entrega.prazo, HOJE_DEMO, 'Atrasada')} />
        </div>
      )}
    </>
  )
}

function TabelaPessoal({ legenda, entregas, acao }: { legenda: string; entregas: EntregaPessoal[]; acao?: (e: EntregaPessoal) => ReactNode }) {
  return (
    <Tabela legenda={legenda}>
      <Cabeca>
        <Th>Entrega</Th>
        <Th>Estado</Th>
        <Th>Prazo</Th>
        {acao && <Th>Ação</Th>}
      </Cabeca>
      <tbody>
        {entregas.map((e) => (
          <Linha key={e.id}>
            <Td>
              <LinkDaEntrega entrega={e} />
            </Td>
            <Td className="whitespace-nowrap">
              <Situacao entrega={e} />
            </Td>
            <Td className="whitespace-nowrap">
              <span className="numeros">{formatarData(e.prazo)}</span>
              <div className="text-xs text-muted">{prazoRelativo(e.prazo)}</div>
            </Td>
            {acao && <Td className="whitespace-nowrap">{acao(e)}</Td>}
          </Linha>
        ))}
      </tbody>
    </Tabela>
  )
}

/** O que pede ação agora: atrasada, devolvida ou já em execução. */
const pedeAcao = (e: EntregaPessoal) =>
  e.estado !== 'Aguardando aprovação' && (e.estado !== 'Planejada' || estaAtrasada(e, HOJE_DEMO))

/** Home do pesquisador: o que fazer agora vem primeiro, com o registro a um clique. */
function SuasEntregas() {
  const consulta = useMinhasEntregas(true)
  if (consulta.isPending || consulta.isError) return null
  const agora = consulta.data.filter(pedeAcao)
  const depois = consulta.data.filter((e) => !pedeAcao(e))
  return (
    <section aria-labelledby="suas-entregas" className="mb-8">
      <h2 id="suas-entregas" className="mb-3 flex items-end gap-3 text-xl font-medium">
        <span className="numero-display text-[56px] text-apoio">{agora.length}</span>
        <span className="pb-1">{agora.length === 1 ? 'entrega para fazer agora' : 'entregas para fazer agora'}</span>
      </h2>
      {agora.length === 0 ? (
        <p className="m-0 text-muted">Nada pedindo ação. Quando uma entrega começar ou voltar da empresa, ela aparece aqui.</p>
      ) : (
        <TabelaPessoal
          legenda="Entregas abertas com você"
          entregas={agora}
          acao={(e) => (
            <Link to={`/projetos/${e.projetoId}/entregas/${e.id}?registrar=1`} className={classesBotao('primario')} aria-label={`Registrar evidência de ${e.titulo}`}>
              Registrar evidência
            </Link>
          )}
        />
      )}
      {depois.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer py-1 font-semibold">Aguardando aprovação ou para depois ({depois.length})</summary>
          <div className="mt-2">
            <TabelaPessoal legenda="Entregas para depois" entregas={depois} />
          </div>
        </details>
      )}
    </section>
  )
}

/** Home da empresa: o que espera a decisão dela, de todos os projetos. */
function AguardandoVoce() {
  const consulta = useMinhasEntregas(true)
  if (consulta.isPending || consulta.isError) return null
  const entregas = consulta.data
  return (
    <section aria-labelledby="aguardando-voce" className="mb-8">
      <h2 id="aguardando-voce" className="mb-3 flex items-end gap-3 text-xl font-medium">
        <span className="numero-display text-[56px] text-apoio">{entregas.length}</span>
        <span className="pb-1">{entregas.length === 1 ? 'entrega aguardando' : 'entregas aguardando'} sua aprovação</span>
      </h2>
      {entregas.length === 0 ? (
        <p className="m-0 text-muted">Nada aguardando a sua aprovação. Quando o instituto enviar uma evidência, a entrega aparece aqui.</p>
      ) : (
        <TabelaPessoal
          legenda="Entregas aguardando sua aprovação"
          entregas={entregas}
          acao={(e) => (
            <Link to={`/projetos/${e.projetoId}/entregas/${e.id}`} className={classesBotao('primario')} aria-label={`Abrir entrega ${e.titulo}`}>
              Abrir entrega
            </Link>
          )}
        />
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
      {usuario?.papel === 'RepresentanteEmpresa' && (
        <>
          <AguardandoVoce />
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
                                <Th>Status</Th>
                <Th className="max-lg:hidden">Maturidade (TRL)</Th>
                <Th className="max-lg:hidden">Marcos</Th>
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

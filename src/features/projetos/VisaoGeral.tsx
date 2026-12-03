import { Abas } from '@/components/Abas'
import { classesBotao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { PainelEscuro } from '@/components/PainelEscuro'
import { PorConsulta } from '@/components/EstadoTela'
import { RotaDeMarcos } from '@/components/RotaDeMarcos'
import { SegmentosChevron } from '@/components/SegmentosChevron'
import { SeloEstado } from '@/components/SeloEstado'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { estaAtrasada } from '@/domain/estados'
import type { Entrega, EventoHistorico, ProjetoResumo, VisaoGeral as VisaoGeralTipo } from '@/domain/tipos'
import { diasEntre, formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { ChevronRight, TriangleAlert } from 'lucide-react'
import { PESSOAS } from '@/mocks/dados'
import { Link, useSearchParams } from 'react-router-dom'
import { useProjeto, useProjetos, useVisaoGeral } from './consultas'

const primeiroNome = (id: string) => PESSOAS.find((p) => p.id === id)?.nome.split(' ')[0] ?? id
const caminhoEntrega = (e: Pick<Entrega, 'projetoId' | 'id'>) => `/projetos/${e.projetoId}/entregas/${e.id}`

/** O prazo em três pedaços para o numeral ficar em destaque: "vence em", 61, "dias". */
function PrazoEmDestaque({ data }: { data: string }) {
  const dias = diasEntre(HOJE_DEMO, data)
  if (dias === 0) return <span className="numero-display text-[56px]">hoje</span>
  const n = Math.abs(dias)
  return (
    <span className="flex items-baseline gap-3">
      <span className="numero-display text-[72px]">{n}</span>
      <span className="text-2xl font-bold">{n === 1 ? 'dia' : 'dias'}</span>
    </span>
  )
}

function RotaDoProjeto({ projetoId, prestacao }: { projetoId: string; prestacao: string }) {
  const consulta = useProjeto(projetoId)
  if (!consulta.data) return null
  return (
    <div className="mt-6">
      <RotaDeMarcos marcos={consulta.data.marcos} inicio={consulta.data.inicio} hoje={HOJE_DEMO} prestacao={prestacao} compacta tom="painel" />
    </div>
  )
}

/** O momento focal da gestora: quanto falta para a prestação de contas e o que ainda não está pronto. */
function FaixaPrestacaoDeContas({
  dados,
  atrasadas,
  primeiraAtrasada,
}: {
  dados: NonNullable<VisaoGeralTipo['proximaPrestacao']>
  atrasadas: number
  primeiraAtrasada?: Entrega
}) {
  const dias = diasEntre(HOJE_DEMO, dados.data)
  const verbo = dias === 0 ? 'vence' : dias > 0 ? 'vence em' : 'venceu há'
  return (
    <PainelEscuro aria-labelledby="prestacao" className="mb-8">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h2 id="prestacao" className="m-0">
            <span className="block text-xl font-medium">
              Prestação de contas {dados.financiador} {verbo}
            </span>
            <span className="mt-1 block">
              <PrazoEmDestaque data={dados.data} />
            </span>
          </h2>
          <p className="m-0 mt-3 text-on-painel-muted">
            <span className="numeros">{formatarData(dados.data)}</span> · {dados.projetoNome}
          </p>
          {atrasadas > 0 && (
            <p className="m-0 mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
              <TriangleAlert aria-hidden size={16} strokeWidth={1.75} />
              {atrasadas} {atrasadas === 1 ? 'entrega atrasada' : 'entregas atrasadas'} no portfólio
              {primeiraAtrasada && (
                <Link to={caminhoEntrega(primeiraAtrasada)} className="inline-block py-[3px] underline">
                  {atrasadas === 1 ? primeiraAtrasada.titulo : 'Abrir a mais antiga'}
                </Link>
              )}
            </p>
          )}
        </div>
        <div className="flex min-w-[240px] flex-col items-start gap-3">
          <div className="w-full">
            <div className="numeros mb-1.5 text-[13px]">
              {dados.entregasAprovadas} de {dados.totalEntregas} entregas do período aprovadas
            </div>
            <SegmentosChevron valor={dados.entregasAprovadas} total={dados.totalEntregas} rotulo="Entregas aprovadas do projeto" tom="painel" />
          </div>
          <Link
            to={`/projetos/${dados.projetoId}/relatorio`}
            className="inline-flex items-center rounded-md border border-on-painel px-4 py-2 font-semibold hover:bg-white/10"
          >
            Ver relatório do período
          </Link>
        </div>
      </div>
      <RotaDoProjeto projetoId={dados.projetoId} prestacao={dados.data} />
    </PainelEscuro>
  )
}

function TabelaDeEntregas({
  legenda,
  itens,
  vazio,
}: {
  legenda: string
  itens: Array<{ entrega: Entrega; projetoNome: string }>
  vazio: string
}) {
  if (itens.length === 0) return <p className="text-muted">{vazio}</p>
  return (
    <Tabela legenda={legenda}>
      <Cabeca>
        <Th>Entrega</Th>
        <Th>Responsável</Th>
        <Th>Prazo</Th>
        <Th>Situação</Th>
      </Cabeca>
      <tbody>
        {itens.map(({ entrega, projetoNome }) => (
          <Linha key={entrega.id}>
            <Td>
              <Link to={caminhoEntrega(entrega)} className="inline-block py-[3px] font-semibold text-apoio hover:underline">
                {entrega.titulo}
              </Link>
              <div className="text-xs text-muted">{projetoNome}</div>
            </Td>
            <Td>{primeiroNome(entrega.responsavelId)}</Td>
            <Td className="numeros whitespace-nowrap font-normal">{formatarData(entrega.prazo)}</Td>
            <Td>
              <span className="inline-flex flex-wrap gap-1">
                <SeloEstado estado={entrega.estado} />
                {estaAtrasada(entrega, HOJE_DEMO) && (
                  <SeloEstado estado="Atrasada" rotulo={prazoRelativo(entrega.prazo, HOJE_DEMO, 'Atrasada')} />
                )}
              </span>
            </Td>
          </Linha>
        ))}
      </tbody>
    </Tabela>
  )
}

function ProjetosAtivos() {
  const consulta = useProjetos()
  return (
    <PorConsulta
      recurso="os projetos ativos"
      consulta={consulta}
      estadoVazio={{ titulo: 'Nenhum projeto ainda', orientacao: 'Crie o primeiro projeto para acompanhar marcos e entregas.' }}
      vazio={(d) => d.length === 0}
    >
      {(projetos: ProjetoResumo[]) => (
        <Tabela legenda="Projetos ativos">
          <Cabeca>
            <Th>Projeto</Th>
            <Th>Financiador</Th>
            <Th>Marcos</Th>
            <Th>Próximo prazo</Th>
          </Cabeca>
          <tbody>
            {projetos
              .filter((p) => p.status !== 'Planejado' && p.status !== 'Concluído')
              .map((p) => (
                <Linha key={p.id}>
                  <Td>
                    <Link to={`/projetos/${p.id}`} className="inline-block py-[3px] font-semibold text-apoio hover:underline">
                      {p.nome}
                    </Link>
                    <div className="text-xs text-muted">{p.empresaNome}</div>
                  </Td>
                  <Td>{p.financiador}</Td>
                  <Td className="w-48">
                    <div className="numeros mb-1.5 text-[13px] font-normal">
                      {p.marcosConcluidos} de {p.totalMarcos} concluídos
                    </div>
                    <SegmentosChevron valor={p.marcosConcluidos} total={p.totalMarcos} rotulo={`Marcos concluídos de ${p.nome}`} />
                  </Td>
                  <Td className="numeros whitespace-nowrap font-normal">
                    {p.proximoPrazo ? formatarData(p.proximoPrazo) : 'Sem prazo aberto'}
                    {p.entregasAtrasadas > 0 && (
                      <div className="text-xs text-atrasado">
                        {p.entregasAtrasadas} {p.entregasAtrasadas === 1 ? 'entrega atrasada' : 'entregas atrasadas'}
                      </div>
                    )}
                  </Td>
                </Linha>
              ))}
          </tbody>
        </Tabela>
      )}
    </PorConsulta>
  )
}

function Atividade({ eventos }: { eventos: EventoHistorico[] }) {
  return (
    <section aria-labelledby="atividade">
      <h2 id="atividade" className="mb-2 text-xl font-medium">
        Atividade recente
      </h2>
      {eventos.length === 0 ? (
        <p className="text-muted">Nada registrado ainda. Envios, aprovações e devoluções aparecem aqui.</p>
      ) : (
        <ul className="m-0 list-none p-0">
          {eventos.map((ev) => (
            <li key={ev.id} className="flex gap-2 border-b border-line py-3 last:border-b-0">
              <ChevronRight aria-hidden size={16} strokeWidth={2} className="mt-1 shrink-0 text-muted" />
              <div>
                {ev.entregaId ? (
                  <Link to={`/projetos/${ev.projetoId}/entregas/${ev.entregaId}`} className="inline-block py-[3px] hover:underline">
                    {ev.texto}
                  </Link>
                ) : (
                  ev.texto
                )}
                <time dateTime={ev.em} className="numeros block text-xs font-normal text-muted">
                  {formatarData(ev.em)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const ABAS = ['atrasadas', 'aguardando', 'ativos'] as const

export function VisaoGeral() {
  const consulta = useVisaoGeral()
  const [busca, setBusca] = useSearchParams()

  return (
    <>
      <CabecalhoPagina titulo="Visão geral" />
      <PorConsulta
        recurso="a visão geral"
        consulta={consulta}
        vazio={(d) => d.projetosAtivos === 0 && d.proximaPrestacao === null}
        estadoVazio={{
          titulo: 'Nenhum projeto em andamento',
          orientacao: 'Crie o primeiro projeto para acompanhar atrasos, aprovações e prestação de contas.',
          acao: (
            <Link to="/projetos/novo" className={classesBotao('primario', 'mt-2')}>
              Novo projeto
            </Link>
          ),
        }}
      >
        {(dados) => {
          const abaPadrao = dados.atrasadas > 0 ? 'atrasadas' : dados.aguardandoAprovacao > 0 ? 'aguardando' : 'ativos'
          const aba = ABAS.find((a) => a === busca.get('aba')) ?? abaPadrao
          const mudar = (valor: string) => {
            const proxima = new URLSearchParams(busca)
            proxima.set('aba', valor)
            setBusca(proxima, { replace: true })
          }
          const naAba = new Set((aba === 'atrasadas' ? dados.atrasos : dados.aguardando).map((i) => i.entrega.id))
          const outrosPrazos = dados.proximosPrazos.filter((i) => !naAba.has(i.entrega.id))
          return (
            <>
              {dados.proximaPrestacao && <FaixaPrestacaoDeContas dados={dados.proximaPrestacao} atrasadas={dados.atrasadas} primeiraAtrasada={dados.atrasos[0]?.entrega} />}
              <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-6 max-lg:grid-cols-1">
                <div className="min-w-0">
                <Abas
                  rotulo="Indicadores"
                  valor={aba}
                  onChange={mudar}
                  abas={[
                    {
                      valor: 'atrasadas',
                      rotulo: `Atrasadas (${dados.atrasadas})`,
                      conteudo: (
                        <TabelaDeEntregas
                          legenda="Entregas atrasadas"
                          itens={dados.atrasos}
                          vazio="Nenhuma entrega atrasada. Os prazos do portfólio estão em dia."
                        />
                      ),
                    },
                    {
                      valor: 'aguardando',
                      rotulo: `Aguardando aprovação (${dados.aguardandoAprovacao})`,
                      conteudo: (
                        <TabelaDeEntregas
                          legenda="Entregas aguardando aprovação da empresa"
                          itens={dados.aguardando}
                          vazio="Nenhuma entrega aguardando aprovação da empresa."
                        />
                      ),
                    },
                    { valor: 'ativos', rotulo: `Projetos ativos (${dados.projetosAtivos})`, conteudo: <ProjetosAtivos /> },
                  ]}
                />
                {aba !== 'ativos' && outrosPrazos.length > 0 && (
                  <section aria-labelledby="proximos" className="mt-8">
                    <h2 id="proximos" className="mb-2 text-xl font-medium">
                      Próximos prazos
                    </h2>
                    <TabelaDeEntregas legenda="Entregas com os próximos prazos" itens={outrosPrazos} vazio="" />
                  </section>
                )}
                </div>
                <Atividade eventos={dados.atividade} />
              </div>
            </>
          )
        }}
      </PorConsulta>
    </>
  )
}

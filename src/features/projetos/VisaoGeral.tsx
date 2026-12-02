import { Abas } from '@/components/Abas'
import { BarraProgresso } from '@/components/BarraProgresso'
import { classesBotao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { Cartao } from '@/components/Cartao'
import { PorConsulta } from '@/components/EstadoTela'
import { SeloEstado } from '@/components/SeloEstado'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { estaAtrasada } from '@/domain/estados'
import type { Entrega, EventoHistorico, ProjetoResumo, VisaoGeral as VisaoGeralTipo } from '@/domain/tipos'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { PESSOAS } from '@/mocks/dados'
import { Link, useSearchParams } from 'react-router-dom'
import { useProjetos, useVisaoGeral } from './consultas'

const primeiroNome = (id: string) => PESSOAS.find((p) => p.id === id)?.nome.split(' ')[0] ?? id
const caminhoEntrega = (e: Pick<Entrega, 'projetoId' | 'id'>) => `/projetos/${e.projetoId}/entregas/${e.id}`

/** Faixa de destaque: o prazo da próxima prestação de contas. */
function FaixaPrestacaoDeContas({ dados }: { dados: NonNullable<VisaoGeralTipo['proximaPrestacao']> }) {
  return (
    <section
      aria-labelledby="prestacao"
      className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-azul-principal p-5 text-on-azul-principal"
    >
      <div className="min-w-0">
        <h2 id="prestacao" className="text-2xl font-bold leading-8">
          Prestação de contas {dados.financiador} {prazoRelativo(dados.data)}
        </h2>
        <p className="m-0 mt-1">
          <span className="numeros">{formatarData(dados.data)}</span> · {dados.projetoNome} ·{' '}
          <span className="numeros">
            {dados.entregasAprovadas} de {dados.totalEntregas}
          </span>{' '}
          entregas aprovadas
        </p>
      </div>
      <Link
        to={`/projetos/${dados.projetoId}/relatorio`}
        className="inline-flex items-center rounded-md border border-on-azul-principal px-4 py-2 font-semibold hover:bg-white/10"
      >
        Ver relatório do período
      </Link>
    </section>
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
                    <div className="numeros mb-1 text-[13px] font-normal">
                      {p.marcosConcluidos} de {p.totalMarcos} concluídos
                    </div>
                    <BarraProgresso valor={p.marcosConcluidos} total={p.totalMarcos} rotulo={`Marcos concluídos de ${p.nome}`} />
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
        <Cartao>
          <ul className="m-0 list-none p-0">
            {eventos.map((ev) => (
              <li key={ev.id} className="border-b border-line px-4 py-3 last:border-b-0">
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
              </li>
            ))}
          </ul>
        </Cartao>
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
          return (
            <>
              {dados.proximaPrestacao && <FaixaPrestacaoDeContas dados={dados.proximaPrestacao} />}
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
                {aba !== 'ativos' && dados.proximosPrazos.length > 0 && (
                  <section aria-labelledby="proximos" className="mt-8">
                    <h2 id="proximos" className="mb-2 text-xl font-medium">
                      Próximos prazos
                    </h2>
                    <TabelaDeEntregas legenda="Entregas com os próximos prazos" itens={dados.proximosPrazos} vazio="" />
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

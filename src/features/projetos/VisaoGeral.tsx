import { Abas } from '@/components/Abas'
import { classesBotao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { DataPrazo } from '@/components/DataPrazo'
import { PorConsulta, VazioSecao } from '@/components/EstadoTela'
import { FaixaPrestacao } from '@/components/FaixaPrestacao'
import { ItemAtividade } from '@/components/ItemAtividade'
import { Lista } from '@/components/Lista'
import { LinkTexto } from '@/components/LinkTexto'
import { RotaDeMarcos } from '@/components/RotaDeMarcos'
import { SegmentosChevron } from '@/components/SegmentosChevron'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { TabelaEntregas, type ItemEntrega } from '@/components/TabelaEntregas'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import type { Entrega, EventoHistorico, ProjetoResumo } from '@/domain/tipos'
import { HOJE_DEMO } from '@/lib/datas'
import { caminhoEntrega, caminhoProjeto } from '@/lib/rotas'
import { Link, useSearchParams } from 'react-router-dom'
import { useProjeto, useProjetos, useVisaoGeral } from './consultas'

function RotaDoProjeto({ projetoId, prestacao }: { projetoId: string; prestacao: string }) {
  const consulta = useProjeto(projetoId)
  if (!consulta.data) return null
  return <RotaDeMarcos marcos={consulta.data.marcos} inicio={consulta.data.inicio} hoje={HOJE_DEMO} prestacao={prestacao} compacta tom="painel" />
}

const comProjeto = (itens: Array<{ entrega: Entrega; projetoNome: string }>): ItemEntrega[] =>
  itens.map(({ entrega, projetoNome }) => ({ ...entrega, projetoNome, evidencias: entrega.evidencias.length }))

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
                    <LinkTexto to={caminhoProjeto(p.id)} forte>
                      {p.nome}
                    </LinkTexto>
                    <TextoSecundario>{p.empresaNome}</TextoSecundario>
                  </Td>
                  <Td>{p.financiador}</Td>
                  <Td className="w-48">
                    <TextoSecundario tamanho="pequeno" numeros tom="principal" className="mb-1.5">
                      {p.marcosConcluidos} de {p.totalMarcos} concluídos
                    </TextoSecundario>
                    <SegmentosChevron valor={p.marcosConcluidos} total={p.totalMarcos} rotulo={`Marcos concluídos de ${p.nome}`} />
                  </Td>
                  <Td semQuebra>
                    {p.proximoPrazo ? <DataPrazo data={p.proximoPrazo} relativo={false} peso="normal" /> : 'Sem prazo aberto'}
                    {p.entregasAtrasadas > 0 && (
                      <TextoSecundario tom="atrasado">
                        {p.entregasAtrasadas} {p.entregasAtrasadas === 1 ? 'entrega atrasada' : 'entregas atrasadas'}
                      </TextoSecundario>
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
      <TituloSecao id="atividade" espaco="medio">
        Atividade recente
      </TituloSecao>
      {eventos.length === 0 ? (
        <VazioSecao>Nada registrado ainda. Envios, aprovações e devoluções aparecem aqui.</VazioSecao>
      ) : (
        <Lista>
          {eventos.map((ev) => (
            <ItemAtividade key={ev.id} texto={ev.texto} data={ev.em} para={ev.entregaId ? caminhoEntrega({ projetoId: ev.projetoId, id: ev.entregaId }) : undefined} />
          ))}
        </Lista>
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
          const prestacao = dados.proximaPrestacao
          const primeira = dados.atrasos[0]?.entrega
          return (
            <>
              {prestacao && (
                <FaixaPrestacao
                  financiador={prestacao.financiador}
                  data={prestacao.data}
                  projetoNome={prestacao.projetoNome}
                  entregasAprovadas={prestacao.entregasAprovadas}
                  totalEntregas={prestacao.totalEntregas}
                  atrasadas={dados.atrasadas}
                  primeiraAtrasada={primeira && { titulo: primeira.titulo, caminho: caminhoEntrega(primeira) }}
                  caminhoRelatorio={`${caminhoProjeto(prestacao.projetoId)}/relatorio`}
                  rota={<RotaDoProjeto projetoId={prestacao.projetoId} prestacao={prestacao.data} />}
                />
              )}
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
                        conteudo:
                          dados.atrasos.length === 0 ? (
                            <VazioSecao>Nenhuma entrega atrasada. Os prazos do portfólio estão em dia.</VazioSecao>
                          ) : (
                            <TabelaEntregas legenda="Entregas atrasadas" itens={comProjeto(dados.atrasos)} colunas={['responsavel', 'data', 'estado']} rotuloEstado="Situação" mostrarProjeto />
                          ),
                      },
                      {
                        valor: 'aguardando',
                        rotulo: `Aguardando aprovação (${dados.aguardandoAprovacao})`,
                        conteudo:
                          dados.aguardando.length === 0 ? (
                            <VazioSecao>Nenhuma entrega aguardando aprovação da empresa.</VazioSecao>
                          ) : (
                            <TabelaEntregas
                              legenda="Entregas aguardando aprovação da empresa"
                              itens={comProjeto(dados.aguardando)}
                              colunas={['responsavel', 'data', 'estado']}
                              rotuloEstado="Situação"
                              mostrarProjeto
                            />
                          ),
                      },
                      { valor: 'ativos', rotulo: `Projetos ativos (${dados.projetosAtivos})`, conteudo: <ProjetosAtivos /> },
                    ]}
                  />
                  {aba !== 'ativos' && outrosPrazos.length > 0 && (
                    <section aria-labelledby="proximos" className="mt-8">
                      <TituloSecao id="proximos" espaco="medio">
                        Próximos prazos
                      </TituloSecao>
                      <TabelaEntregas
                        legenda="Entregas com os próximos prazos"
                        itens={comProjeto(outrosPrazos)}
                        colunas={['responsavel', 'data', 'estado']}
                        rotuloEstado="Situação"
                        mostrarProjeto
                      />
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

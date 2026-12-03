import { Abas } from '@/components/Abas'
import { Botao } from '@/components/Botao'
import { Cartao } from '@/components/Cartao'
import { PorConsulta } from '@/components/EstadoTela'
import { EscalaTRL } from '@/components/EscalaTRL'
import { PainelEscuro } from '@/components/PainelEscuro'
import { RotaDeMarcos } from '@/components/RotaDeMarcos'
import { SeloEstado } from '@/components/SeloEstado'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { estaAtrasada } from '@/domain/estados'
import type { Entrega, EstadoEntrega, MarcoDetalhe, Papel, Pessoa, ProjetoDetalhe } from '@/domain/tipos'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { PESSOAS } from '@/mocks/dados'
import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AguardandoSuaAprovacao } from './AguardandoSuaAprovacao'
import { useProjeto } from './consultas'
import { NovaEntrega } from './NovaEntrega'

const ABAS = ['marcos', 'entregas', 'participantes', 'historico'] as const
const COLUNAS: EstadoEntrega[] = ['Planejada', 'Em execução', 'Aguardando aprovação', 'Devolvida', 'Aprovada']

const nomeDe = (id: string) => PESSOAS.find((p) => p.id === id)?.nome.split(' ')[0] ?? id
const caminhoEntrega = (e: Pick<Entrega, 'projetoId' | 'id'>) => `/projetos/${e.projetoId}/entregas/${e.id}`

/**
 * Marco que mais pede atenção. Para a empresa, o que tem entrega aguardando a aprovação dela;
 * para os demais, o que tem entrega atrasada. Senão, o primeiro em execução.
 */
function marcoInicial(marcos: MarcoDetalhe[], papel: Papel, historico: ProjetoDetalhe['historico']): string {
  if (papel === 'RepresentanteEmpresa') {
    const aguardando = marcos.find((m) => m.entregas.some((e) => e.estado === 'Aguardando aprovação'))
    if (aguardando) return aguardando.id
  }
  const comAtraso = marcos.find((m) => m.entregas.some((e) => estaAtrasada(e, HOJE_DEMO)))
  // Sem atraso, abre onde algo acabou de acontecer: depois de uma aprovação, é o marco que avançou.
  const ultimaEntrega = historico.find((h) => h.entregaId)?.entregaId
  const comNovidade = marcos.find((m) => m.entregas.some((e) => e.id === ultimaEntrega))
  return (comAtraso ?? comNovidade ?? marcos.find((m) => m.estado === 'Em execução') ?? marcos[0])?.id ?? ''
}

function SelosDaEntrega({ entrega }: { entrega: Entrega }) {
  const atrasada = estaAtrasada(entrega, HOJE_DEMO)
  return (
    <span className="inline-flex flex-wrap gap-1">
      <SeloEstado estado={entrega.estado} />
      {atrasada && <SeloEstado estado="Atrasada" rotulo={prazoRelativo(entrega.prazo, HOJE_DEMO, 'Atrasada')} />}
    </span>
  )
}

function EntregasDoMarco({ projeto, marco, usuario }: { projeto: ProjetoDetalhe; marco: MarcoDetalhe; usuario: Pessoa }) {
  const [criando, setCriando] = useState(false)
  const gatilho = useRef<HTMLButtonElement>(null)
  const gestora = usuario.papel === 'GestorPMO'
  return (
    <section aria-labelledby="entregas-do-marco">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 id="entregas-do-marco" className="text-xl font-medium">
          Entregas do marco {marco.ordem}
        </h2>
        {gestora && (
          <Botao ref={gatilho} onClick={() => setCriando(true)}>
            <Plus aria-hidden size={16} strokeWidth={1.75} />
            Nova entrega
          </Botao>
        )}
      </div>
      {gestora && (
        <NovaEntrega projeto={projeto} marco={marco} aberto={criando} onFechar={() => setCriando(false)} devolverFoco={() => gatilho.current?.focus()} />
      )}
      {marco.entregas.length === 0 ? (
        <p className="text-muted">
          {gestora
            ? 'Este marco ainda não tem entregas. Use "Nova entrega" para cadastrar o que precisa ser produzido.'
            : 'Este marco ainda não tem entregas. A gestão do PMO cadastra o que precisa ser produzido.'}
        </p>
      ) : (
      <Tabela legenda={`Entregas do marco ${marco.ordem}, ${marco.titulo}`}>
        <Cabeca>
          <Th>Entrega</Th>
          <Th>Responsável</Th>
          <Th>Prazo</Th>
          <Th>Evidências</Th>
          <Th>Estado</Th>
        </Cabeca>
        <tbody>
          {marco.entregas.map((entrega) => (
            <Linha key={entrega.id}>
              <Td className="font-semibold">
                <Link to={caminhoEntrega(entrega)} className="inline-block py-[3px] text-apoio hover:underline">
                  {entrega.titulo}
                </Link>
              </Td>
              <Td>
                {nomeDe(entrega.responsavelId)}
                {entrega.responsavelId === usuario.id && <span className="text-muted"> (você)</span>}
              </Td>
              <Td className="numeros whitespace-nowrap font-normal">
                {formatarData(entrega.prazo)}
                <div className="text-xs text-muted">{entrega.estado === 'Aprovada' ? 'concluída' : prazoRelativo(entrega.prazo, HOJE_DEMO, 'venceu')}</div>
              </Td>
              <Td className="numeros">{entrega.evidencias.length}</Td>
              <Td>
                <SelosDaEntrega entrega={entrega} />
              </Td>
            </Linha>
          ))}
        </tbody>
      </Tabela>
      )}
    </section>
  )
}

function AbaMarcos({ projeto, usuario }: { projeto: ProjetoDetalhe; usuario: Pessoa }) {
  const [busca, setBusca] = useSearchParams()
  const marcoId = busca.get('marco') ?? marcoInicial(projeto.marcos, usuario.papel, projeto.historico)
  const marco = projeto.marcos.find((m) => m.id === marcoId) ?? projeto.marcos[0]
  if (!marco) return null

  function selecionar(id: string) {
    const proxima = new URLSearchParams(busca)
    proxima.set('marco', id)
    setBusca(proxima, { replace: true })
  }

  return (
    <>
      <div className="mb-6">
        <RotaDeMarcos
          marcos={projeto.marcos}
          inicio={projeto.inicio}
          hoje={HOJE_DEMO}
          prestacao={projeto.proximaPrestacaoContas}
          selecionadoId={marco.id}
          onSelecionar={selecionar}
        />
      </div>
      <EntregasDoMarco key={marco.id} projeto={projeto} marco={marco} usuario={usuario} />
    </>
  )
}

function AbaEntregas({ projeto }: { projeto: ProjetoDetalhe }) {
  const todas = projeto.marcos.flatMap((m) => m.entregas)
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[960px] grid-cols-5 gap-3">
        {COLUNAS.map((estado) => {
          const doEstado = todas.filter((e) => e.estado === estado)
          return (
            <section key={estado} aria-label={`${estado}, ${doEstado.length}`} className="flex flex-col gap-2">
              <h2 className="flex items-center justify-between text-[13px] font-semibold">
                {estado}
                <span className="numeros text-muted">{doEstado.length}</span>
              </h2>
              {doEstado.length === 0 && <p className="text-[13px] text-muted">Nenhuma entrega.</p>}
              {doEstado.map((entrega) => (
                <Cartao key={entrega.id} className="flex flex-col gap-2 p-3">
                  <Link to={caminhoEntrega(entrega)} className="inline-block py-[3px] text-[14px] font-semibold leading-5 text-apoio hover:underline">
                    {entrega.titulo}
                  </Link>
                  <span className="text-xs text-muted">
                    {nomeDe(entrega.responsavelId)} · {formatarData(entrega.prazo)}
                  </span>
                  {estaAtrasada(entrega, HOJE_DEMO) && (
                    <SeloEstado estado="Atrasada" rotulo={prazoRelativo(entrega.prazo, HOJE_DEMO, 'Atrasada')} />
                  )}
                </Cartao>
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function AbaParticipantes({ projeto }: { projeto: ProjetoDetalhe }) {
  return (
    <Tabela legenda="Participantes do projeto">
      <Cabeca>
        <Th>Nome</Th>
        <Th>Cargo</Th>
        <Th>Organização</Th>
        <Th>Papel</Th>
      </Cabeca>
      <tbody>
        {projeto.participantes.map((p) => (
          <Linha key={p.id}>
            <Td className="font-semibold">{p.nome}</Td>
            <Td>{p.cargo}</Td>
            <Td>{p.organizacao}</Td>
            <Td>{ROTULO_PAPEL[p.papel]}</Td>
          </Linha>
        ))}
      </tbody>
    </Tabela>
  )
}

function AbaHistorico({ projeto }: { projeto: ProjetoDetalhe }) {
  if (projeto.historico.length === 0) {
    return <p className="text-muted">Nada registrado ainda. As aprovações, devoluções e envios aparecem aqui.</p>
  }
  return (
    <Cartao>
      <ul className="m-0 list-none p-0">
        {projeto.historico.map((evento) => (
          <li key={evento.id} className="flex items-baseline justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0">
            <span>
              {evento.entregaId ? (
                <Link to={`/projetos/${projeto.id}/entregas/${evento.entregaId}`} className="inline-block py-[3px] hover:underline">
                  {evento.texto}
                </Link>
              ) : (
                evento.texto
              )}
            </span>
            <time dateTime={evento.em} className="numeros shrink-0 text-[13px] font-normal text-muted">
              {formatarData(evento.em)}
            </time>
          </li>
        ))}
      </ul>
    </Cartao>
  )
}

export function Workspace() {
  const { projetoId = '' } = useParams()
  const { usuario } = useSessao()
  const [busca, setBusca] = useSearchParams()
  const consulta = useProjeto(projetoId)
  const aba = ABAS.find((a) => a === busca.get('aba')) ?? 'marcos'

  function trocarAba(valor: string) {
    const proxima = new URLSearchParams(busca)
    proxima.set('aba', valor)
    setBusca(proxima, { replace: true })
  }

  if (!usuario) return null

  return (
    <PorConsulta
        recurso="o projeto"
      tituloDePagina
      consulta={consulta}
      vazio={(p) => p.marcos.length === 0}
      estadoVazio={{
        titulo: 'Este projeto ainda não tem marcos',
        orientacao: 'Os marcos do plano de trabalho são definidos na criação do projeto.',
      }}
    >
      {(projeto) => (
        <>
          <PainelEscuro aria-labelledby="titulo-projeto" className="mb-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 max-w-[720px]">
                <h1 id="titulo-projeto" className="text-[32px] leading-10">
                  {projeto.nome}
                </h1>
                <p className="m-0 mt-2 text-on-painel-muted">
                  {projeto.financiador} · {projeto.empresaNome} · <span className="numeros font-normal">{formatarData(projeto.inicio)} a {formatarData(projeto.fim)}</span>
                </p>
                <div className="mt-4">
                  <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} tom="painel" />
                </div>
                <p className="m-0 mt-4 text-[13px] text-on-painel-muted">
                  Participantes: {projeto.participantes.map((p) => p.nome.split(' ')[0]).join(', ')}
                </p>
              </div>
              {usuario.papel === 'GestorPMO' && (
                <Link
                  to={`/projetos/${projeto.id}/relatorio`}
                  className="inline-flex items-center rounded-md border border-on-painel px-4 py-2 font-semibold hover:bg-white/10"
                >
                  Relatório do período
                </Link>
              )}
            </div>
          </PainelEscuro>
          {usuario.papel === 'RepresentanteEmpresa' && <AguardandoSuaAprovacao projeto={projeto} />}
          <Abas
            rotulo="Seções do projeto"
            valor={aba}
            onChange={trocarAba}
            abas={[
              { valor: 'marcos', rotulo: 'Marcos', conteudo: <AbaMarcos projeto={projeto} usuario={usuario} /> },
              { valor: 'entregas', rotulo: 'Entregas', conteudo: <AbaEntregas projeto={projeto} /> },
              { valor: 'participantes', rotulo: 'Participantes', conteudo: <AbaParticipantes projeto={projeto} /> },
              { valor: 'historico', rotulo: 'Histórico', conteudo: <AbaHistorico projeto={projeto} /> },
            ]}
          />
        </>
      )}
    </PorConsulta>
  )
}

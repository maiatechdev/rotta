import logoPositivo from '@/assets/brand/rotta-logo-positivo.webp'
import { Botao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { PorConsulta } from '@/components/EstadoTela'
import { SeloEstado } from '@/components/SeloEstado'
import { entraNoPeriodo, estadoDoMarco, estaAtrasada } from '@/domain/estados'
import type { Entrega, MarcoDetalhe, ProjetoDetalhe } from '@/domain/tipos'
import { useProjeto } from '@/features/projetos/consultas'
import { adicionarMeses, diasEntre, formatarData, HOJE_DEMO } from '@/lib/datas'
import { formatarTamanho } from '@/lib/formato'
import { PESSOAS } from '@/mocks/dados'
import { Printer } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

const nomeDe = (id: string) => PESSOAS.find((p) => p.id === id)?.nome ?? id
const primeiroNome = (id: string) => nomeDe(id).split(' ')[0]

/** Prestação de contas semestral: o período termina na data da prestação e começa no máximo seis meses antes. */
function periodoDoRelatorio(projeto: ProjetoDetalhe) {
  const fim = projeto.proximaPrestacaoContas
  const seisMeses = adicionarMeses(fim, -6)
  return { inicio: seisMeses > projeto.inicio ? seisMeses : projeto.inicio, fim }
}

/** Dias entre o prazo e a aprovação. Zero ou menos quando foi no prazo ou não foi aprovada. */
function diasAposOPrazo(entrega: Entrega): number {
  return entrega.aprovacao ? diasEntre(entrega.prazo, entrega.aprovacao.em) : 0
}

function Resumo({ projeto }: { projeto: ProjetoDetalhe }) {
  const entregas = projeto.marcos.flatMap((m) => m.entregas)
  const evidencias = entregas.reduce((total, e) => total + e.evidencias.length, 0)
  const itens = [
    { rotulo: 'Entregas aprovadas', valor: `${entregas.filter((e) => e.estado === 'Aprovada').length} de ${entregas.length}` },
    { rotulo: 'Evidências registradas', valor: String(evidencias) },
    {
      rotulo: 'Marcos concluídos',
      valor: `${projeto.marcos.filter((m) => estadoDoMarco(m.entregas) === 'Concluído').length} de ${projeto.marcos.length}`,
    },
    { rotulo: 'Entregas atrasadas', valor: String(entregas.filter((e) => estaAtrasada(e, HOJE_DEMO)).length) },
    { rotulo: 'Aprovadas após o prazo', valor: String(entregas.filter((e) => diasAposOPrazo(e) > 0).length) },
  ]
  return (
    <dl className="m-0 grid grid-cols-5 gap-4 border-y border-line py-4 max-md:grid-cols-2">
      {itens.map((item) => (
        <div key={item.rotulo}>
          <dt className="text-xs text-muted">{item.rotulo}</dt>
          <dd className="numeros m-0 text-xl">{item.valor}</dd>
        </div>
      ))}
    </dl>
  )
}

function Evidencias({ entrega, codigos }: { entrega: Entrega; codigos: Map<string, string> }) {
  if (entrega.evidencias.length === 0) {
    return <span className="text-muted">Sem evidência registrada</span>
  }
  return (
    <ul className="m-0 list-none p-0">
      {entrega.evidencias.map((ev) => (
        <li key={ev.id}>
          <span className="numeros mr-1 text-xs">{codigos.get(ev.id)}</span>
          {ev.nomeArquivo}{' '}
          <span className="numeros text-xs font-normal text-muted">
            {formatarTamanho(ev.tamanhoKb)} · enviada em {formatarData(ev.enviadaEm)}
          </span>
        </li>
      ))}
    </ul>
  )
}

function Aprovacao({ entrega }: { entrega: Entrega }) {
  if (entrega.aprovacao) {
    const atraso = diasAposOPrazo(entrega)
    return (
      <div className="border-t border-line-strong pt-1">
        Aprovada por {primeiroNome(entrega.aprovacao.porId)}
        <div className="numeros text-xs font-normal text-muted">{formatarData(entrega.aprovacao.em)}</div>
        {atraso > 0 && (
          <div className="text-xs font-normal text-atrasado">
            {atraso} {atraso === 1 ? 'dia' : 'dias'} após o prazo
          </div>
        )}
      </div>
    )
  }
  if (entrega.estado === 'Devolvida') {
    const devolucao = entrega.devolucao
    return (
      <>
        Devolvida
        {devolucao && (
          <div className="text-xs font-normal text-muted">
            {primeiroNome(devolucao.porId)}, em {formatarData(devolucao.em)}: {devolucao.motivo}
          </div>
        )}
      </>
    )
  }
  if (entrega.estado === 'Aguardando aprovação') return <span className="text-muted">Aguardando decisão da empresa</span>
  return <span className="text-muted">{estaAtrasada(entrega, HOJE_DEMO) ? 'Pendente, prazo vencido' : 'Pendente'}</span>
}

function SecaoMarco({ marco, codigos }: { marco: MarcoDetalhe; codigos: Map<string, string> }) {
  return (
    <section aria-labelledby={`marco-${marco.id}`} className="break-inside-avoid-page">
      <h2 id={`marco-${marco.id}`} className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-medium">
        Marco {marco.ordem}: {marco.titulo}
        <SeloEstado estado={marco.estado} />
      </h2>
      <p className="m-0 mb-2 text-[13px] text-muted">
        Prazo do marco: <span className="numeros font-normal">{formatarData(marco.prazo)}</span>
      </p>
      <div className="overflow-x-auto print:overflow-visible" role="region" aria-label={`Tabela de entregas do marco ${marco.ordem}`} tabIndex={0}>
      <table className="w-full min-w-[840px] table-fixed border-collapse text-[13px] leading-5 print:min-w-0">
        <caption className="sr-only">Entregas do marco {marco.ordem}</caption>
        <colgroup>
          <col className="w-[24%]" />
          <col className="w-[11%]" />
          <col className="w-[23%]" />
          <col className="w-[26%]" />
          <col className="w-[16%]" />
        </colgroup>
        <thead>
          <tr className="border-b border-line-strong text-left text-xs text-muted">
            <th scope="col" className="py-1.5 pr-3 font-semibold">Entrega</th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">Prazo</th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">Estado</th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">Evidências</th>
            <th scope="col" className="py-1.5 font-semibold">Aprovação da empresa</th>
          </tr>
        </thead>
        <tbody>
          {marco.entregas.map((entrega) => (
            <tr key={entrega.id} className="break-inside-avoid border-b border-line align-top">
              <td className="py-2 pr-3 font-semibold">
                {entrega.titulo}
                <div className="text-xs font-normal text-muted">Responsável: {primeiroNome(entrega.responsavelId)}</div>
              </td>
              <td className="numeros whitespace-nowrap py-2 pr-3 font-normal">{formatarData(entrega.prazo)}</td>
              <td className="py-2 pr-3">
                <span className="inline-flex flex-wrap gap-1">
                  <SeloEstado estado={entrega.estado} />
                  {estaAtrasada(entrega, HOJE_DEMO) && <SeloEstado estado="Atrasada" />}
                </span>
              </td>
              <td className="py-2 pr-3">
                <Evidencias entrega={entrega} codigos={codigos} />
              </td>
              <td className="py-2">
                <Aprovacao entrega={entrega} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  )
}

function Pendencias({ projeto }: { projeto: ProjetoDetalhe }) {
  const abertas = projeto.marcos.flatMap((m) => m.entregas).filter((e) => e.estado !== 'Aprovada')
  if (abertas.length === 0) return null
  const semEvidencia = abertas.filter((e) => e.evidencias.length === 0).length
  return (
    <section aria-labelledby="pendencias">
      <h2 id="pendencias" className="mb-1 text-xl font-medium">
        Pendências para a prestação de contas
      </h2>
      <p className="m-0">
        {abertas.length} {abertas.length === 1 ? 'entrega ainda não foi aprovada' : 'entregas ainda não foram aprovadas'}
        {semEvidencia > 0 && `; ${semEvidencia} ${semEvidencia === 1 ? 'está' : 'estão'} sem evidência registrada`}.
      </p>
    </section>
  )
}

/** O que ainda não entra neste período aparece à parte, sem contar como pendência. */
function ProximosPeriodos({ marcos }: { marcos: MarcoDetalhe[] }) {
  if (marcos.length === 0) return null
  return (
    <section aria-labelledby="proximos-periodos" className="break-inside-avoid-page">
      <h2 id="proximos-periodos" className="mb-1 text-xl font-medium">
        Próximos períodos
      </h2>
      <ul className="m-0 list-none p-0 text-[13px]">
        {marcos.flatMap((m) =>
          m.entregas.map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-x-4 border-b border-line py-1.5">
              <span>
                Marco {m.ordem}: {e.titulo}
              </span>
              <span className="numeros font-normal text-muted">prazo {formatarData(e.prazo)}</span>
            </li>
          )),
        )}
      </ul>
    </section>
  )
}

export function Relatorio() {
  const { projetoId = '' } = useParams()
  const consulta = useProjeto(projetoId)

  return (
    <PorConsulta
        recurso="o relatório"
      tituloDePagina
      consulta={consulta}
      vazio={(p) => p.marcos.every((m) => m.entregas.length === 0)}
      estadoVazio={{
        titulo: 'Sem entregas para o relatório',
        orientacao: 'O relatório sai das entregas e evidências registradas. Registre as primeiras entregas do projeto.',
      }}
    >
      {(projeto) => {
        const periodo = periodoDoRelatorio(projeto)
        const separar = (dentro: boolean) =>
          projeto.marcos
            .map((m) => ({ ...m, entregas: m.entregas.filter((e) => entraNoPeriodo(e, periodo.fim) === dentro) }))
            .filter((m) => m.entregas.length > 0)
        const doPeriodo = { ...projeto, marcos: separar(true) }
        const codigos = new Map(
          projeto.marcos
            .flatMap((m) => m.entregas.flatMap((e) => e.evidencias))
            .map((ev, i) => [ev.id, `E-${String(i + 1).padStart(2, '0')}`] as const),
        )
        const codigoDoProjeto = `${projeto.id.slice(0, 3).toUpperCase()}-${projeto.inicio.slice(0, 4)}`
        return (
          <>
            <div className="print:hidden">
              <nav aria-label="Onde você está" className="mb-2 text-[13px] text-muted">
                <Link to="/projetos" className="hover:underline">
                  Projetos
                </Link>
                {' / '}
                <Link to={`/projetos/${projeto.id}`} className="hover:underline">
                  {projeto.nome}
                </Link>
              </nav>
              <CabecalhoPagina
                titulo="Relatório do período"
                descricao="Pré-visualização do que será enviado ao financiador. Exportar PDF abre a impressão do navegador: escolha Salvar como PDF."
                acoes={
                  <Botao variante="primario" onClick={() => window.print()}>
                    <Printer aria-hidden size={18} strokeWidth={1.75} />
                    Exportar PDF
                  </Botao>
                }
              />
            </div>

            <article
              aria-label="Relatório do período"
              className="mx-auto flex max-w-[920px] flex-col gap-6 rounded-md border border-line bg-raised p-8 print:max-w-none print:border-0 print:p-0"
            >
              <header className="border-b-2 border-ink pb-5">
                <div className="mb-5 flex items-start justify-between gap-4">
                  <img src={logoPositivo} alt="Rotta" className="h-10 w-auto" />
                  <dl className="m-0 text-right text-[13px] leading-5">
                    <dt className="sr-only">Código do projeto</dt>
                    <dd className="numeros m-0">{codigoDoProjeto}</dd>
                    <dt className="sr-only">Gerado em</dt>
                    <dd className="m-0 text-muted">
                      Gerado em <span className="numeros font-normal">{formatarData(HOJE_DEMO)}</span>
                    </dd>
                  </dl>
                </div>
                <p className="m-0 text-[13px] text-muted">Instituto de Tecnologia Exemplo · Relatório do período para {projeto.financiador}</p>
                <h1 className="mt-1 text-[28px] leading-9">{projeto.nome}</h1>
                <p className="m-0 mt-2">
                  Empresa parceira: {projeto.empresaNome} · Período:{' '}
                  <span className="numeros font-normal">
                    {formatarData(periodo.inicio)} a {formatarData(periodo.fim)}
                  </span>{' '}
                  · TRL {projeto.trlAtual}, meta {projeto.trlMeta}
                </p>
              </header>
              <Resumo projeto={doPeriodo} />
              {doPeriodo.marcos.map((marco) => (
                <SecaoMarco key={marco.id} marco={marco} codigos={codigos} />
              ))}
              <Pendencias projeto={doPeriodo} />
              <ProximosPeriodos marcos={separar(false)} />
            </article>
          </>
        )
      }}
    </PorConsulta>
  )
}

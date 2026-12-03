import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { Cartao } from '@/components/Cartao'
import { PassosDoEstado } from '@/components/PassosDoEstado'
import { NovoComentario } from './NovoComentario'
import { VerEvidencia } from './VerEvidencia'
import { PorConsulta } from '@/components/EstadoTela'
import { SeloEstado } from '@/components/SeloEstado'
import { ACOES_POR_ESTADO, estaAtrasada } from '@/domain/estados'
import type { Entrega as EntregaTipo, Evidencia, Pessoa, ProjetoDetalhe } from '@/domain/tipos'
import { useEntrega, useProjeto } from '@/features/projetos/consultas'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { formatarTamanho } from '@/lib/formato'
import { PESSOAS } from '@/mocks/dados'
import { CircleCheck, FileText } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Botao } from '@/components/Botao'
import { DecisaoDaEmpresa } from './DecisaoDaEmpresa'
import { RegistrarEvidencia } from './RegistrarEvidencia'

const nomeDe = (id: string) => PESSOAS.find((p) => p.id === id)?.nome ?? id
const primeiroNome = (id: string) => nomeDe(id).split(' ')[0]

function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="text-xl font-medium">
        {titulo}
      </h2>
      {children}
    </section>
  )
}

function Evidencias({ entrega }: { entrega: EntregaTipo }) {
  const [aberta, setAberta] = useState<Evidencia | null>(null)
  const gatilho = useRef<HTMLElement | null>(null)
  if (entrega.evidencias.length === 0) {
    return <p className="text-muted">Nenhuma evidência ainda. O responsável registra a prova da entrega por aqui.</p>
  }
  return (
    <Cartao>
      <ul className="m-0 list-none p-0">
        {entrega.evidencias.map((ev) => (
          <li key={ev.id} className="flex gap-3 border-b border-line px-4 py-3 last:border-b-0">
            <FileText aria-hidden size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted" />
            <div className="min-w-0">
              <div className="font-semibold">
                {ev.nomeArquivo} <span className="numeros text-[13px] font-normal text-muted">{formatarTamanho(ev.tamanhoKb)}</span>
              </div>
              {ev.descricao && <p className="m-0">{ev.descricao}</p>}
              <p className="m-0 text-[13px] text-muted">
                Enviada por {primeiroNome(ev.enviadaPor)} em {formatarData(ev.enviadaEm)}
              </p>
              <Botao
                variante="texto"
                className="-ml-2"
                aria-label={`Abrir ${ev.nomeArquivo}`}
                onClick={(e) => {
                  gatilho.current = e.currentTarget
                  setAberta(ev)
                }}
              >
                Abrir arquivo
              </Botao>
            </div>
          </li>
        ))}
      </ul>
      <VerEvidencia evidencia={aberta} onFechar={() => setAberta(null)} devolverFoco={() => gatilho.current?.focus()} />
    </Cartao>
  )
}

function Conversa({ entrega }: { entrega: EntregaTipo }) {
  return (
    <>
      <Comentarios entrega={entrega} />
      <NovoComentario key={entrega.id} entregaId={entrega.id} />
    </>
  )
}

function Comentarios({ entrega }: { entrega: EntregaTipo }) {
  if (entrega.comentarios.length === 0) return <p className="text-muted">Nenhum comentário ainda.</p>
  return (
    <Cartao>
      <ul className="m-0 list-none p-0">
        {entrega.comentarios.map((c) => (
          <li key={c.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="m-0 text-[13px] text-muted">
              <span className="font-semibold text-ink">{nomeDe(c.autorId)}</span> · {formatarData(c.criadoEm)}
            </p>
            <p className="m-0">{c.texto}</p>
          </li>
        ))}
      </ul>
    </Cartao>
  )
}

function HistoricoDaEntrega({ projeto, entregaId }: { projeto: ProjetoDetalhe; entregaId: string }) {
  const eventos = projeto.historico.filter((h) => h.entregaId === entregaId)
  if (eventos.length === 0) return <p className="text-muted">Nada registrado ainda.</p>
  return (
    <Cartao>
      <ul className="m-0 list-none p-0">
        {eventos.map((ev) => (
          <li key={ev.id} className="flex items-baseline justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0">
            <span>{ev.texto}</span>
            <time dateTime={ev.em} className="numeros shrink-0 text-[13px] font-normal text-muted">
              {formatarData(ev.em)}
            </time>
          </li>
        ))}
      </ul>
    </Cartao>
  )
}

type Decisao = 'aprovar' | 'devolver' | 'evidencia'
type Retorno = Decisao | null

/** Aviso do que acabou de acontecer: a mudança precisa ser visível na hora. */
function AvisoDeRetorno({ retorno, entrega, projeto }: { retorno: Retorno; entrega: EntregaTipo; projeto: ProjetoDetalhe }) {
  if (!retorno) return null
  const marco = projeto.marcos.find((m) => m.id === entrega.marcoId)
  const aprovadas = marco?.entregas.filter((e) => e.estado === 'Aprovada').length ?? 0
  const empresa = projeto.participantes.find((p) => p.papel === 'RepresentanteEmpresa')
  const texto =
    retorno === 'evidencia'
      ? `Evidência enviada. A entrega agora está Aguardando aprovação e ${empresa?.nome.split(' ')[0] ?? 'a empresa parceira'} foi avisado.`
      : retorno === 'aprovar'
      ? `Entrega aprovada. O marco ${marco?.ordem} tem ${aprovadas} de ${marco?.entregas.length} entregas aprovadas. A equipe do instituto foi avisada.`
      : `Entrega devolvida. ${primeiroNome(entrega.responsavelId)} foi avisado e pode registrar uma nova evidência.`
  return (
    <div role="status" className="mb-6 flex items-start gap-2 rounded-md border border-aprovado bg-raised p-4">
      <CircleCheck aria-hidden size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-aprovado" />
      <p className="m-0 font-medium">{texto}</p>
    </div>
  )
}

function Acoes({
  entrega,
  usuario,
  onDecidida,
  onRegistrar,
}: {
  entrega: EntregaTipo
  usuario: Pessoa
  onDecidida: (d: 'aprovar' | 'devolver') => void
  onRegistrar: (gatilho: HTMLElement) => void
}) {
  const permitido = ACOES_POR_ESTADO[entrega.estado]

  if (usuario.papel === 'RepresentanteEmpresa') {
    return permitido.empresaDecide ? (
      <DecisaoDaEmpresa entregaId={entrega.id} onDecidida={onDecidida} />
    ) : (
      <p className="m-0 text-muted">
        {entrega.estado === 'Aprovada' ? 'Você já aprovou esta entrega.' : 'Esta entrega ainda não foi enviada para a sua aprovação.'}
      </p>
    )
  }
  if (usuario.papel === 'Pesquisador') {
    return permitido.pesquisadorRegistra ? (
      <>
        <p className="m-0 text-muted">
          {entrega.estado === 'Devolvida'
            ? 'A empresa devolveu esta entrega. Leia o comentário e envie uma nova evidência.'
            : 'Registre a evidência quando a entrega estiver pronta.'}
        </p>
        <Botao variante="primario" onClick={(e) => onRegistrar(e.currentTarget)}>
          Registrar evidência
        </Botao>
      </>
    ) : (
      <p className="m-0 text-muted">
        {entrega.estado === 'Aprovada' ? 'Entrega aprovada pela empresa.' : 'Aguardando a decisão da empresa parceira.'}
      </p>
    )
  }
  return <p className="m-0 text-muted">A aprovação desta entrega é da empresa parceira. A gestão acompanha por aqui.</p>
}

export function Entrega() {
  const { projetoId = '', entregaId = '' } = useParams()
  const { usuario } = useSessao()
  const consultaEntrega = useEntrega(entregaId)
  const consultaProjeto = useProjeto(projetoId)
  const [decisaoTomada, setDecisaoTomada] = useState<{ decisao: Decisao; usuarioId: string } | null>(null)
  // A lista do pesquisador abre a entrega já com o painel de registro (?registrar=1).
  const [painelAberto, setPainelAberto] = useState(() => new URLSearchParams(window.location.search).get('registrar') === '1')
  const gatilho = useRef<HTMLElement | null>(null)

  if (!usuario) return null
  // O aviso vale só para quem tomou a decisão: trocar de papel na demonstração o esconde.
  const retorno: Retorno = decisaoTomada?.usuarioId === usuario.id ? decisaoTomada.decisao : null

  return (
    <PorConsulta tituloDePagina recurso="a entrega" consulta={consultaEntrega} estadoVazio={{ titulo: '', orientacao: '' }}>
      {(entrega) => (
        <PorConsulta tituloDePagina recurso="o projeto desta entrega" consulta={consultaProjeto} estadoVazio={{ titulo: '', orientacao: '' }}>
          {(projeto) => {
            const marco = projeto.marcos.find((m) => m.id === entrega.marcoId)
            const atrasada = estaAtrasada(entrega, HOJE_DEMO)
            return (
              <>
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
                  titulo={entrega.titulo}
                  descricao={
                    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex flex-wrap gap-1">
                        <SeloEstado estado={entrega.estado} />
                        {atrasada && <SeloEstado estado="Atrasada" rotulo={prazoRelativo(entrega.prazo, HOJE_DEMO, 'Atrasada')} />}
                      </span>
                      <span>Responsável: {nomeDe(entrega.responsavelId)}</span>
                      <span className="numeros font-normal">
                        Prazo: {formatarData(entrega.prazo)}
                        {entrega.estado !== 'Aprovada' && ` (${prazoRelativo(entrega.prazo, HOJE_DEMO, 'venceu')})`}
                      </span>
                      {marco && <span>Marco {marco.ordem}: {marco.titulo}</span>}
                    </span>
                  }
                />
                <AvisoDeRetorno retorno={retorno} entrega={entrega} projeto={projeto} />
                <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-6 max-lg:grid-cols-1">
                  <div className="flex flex-col gap-6">
                    <Secao id="descricao" titulo="Descrição">
                      <p className="m-0 max-w-prose">{entrega.descricao || <span className="text-muted">Esta entrega não tem descrição.</span>}</p>
                    </Secao>
                    <Secao id="evidencias" titulo="Evidências">
                      <Evidencias entrega={entrega} />
                    </Secao>
                    <Secao id="comentarios" titulo="Comentários">
                      <Conversa entrega={entrega} />
                    </Secao>
                    <Secao id="historico" titulo="Histórico">
                      <HistoricoDaEntrega projeto={projeto} entregaId={entrega.id} />
                    </Secao>
                  </div>
                  <aside aria-label="Situação e ações" className="flex flex-col gap-4 self-start">
                    <Cartao className="p-4">
                      <h2 className="mb-3 text-xl font-medium">Situação</h2>
                      <PassosDoEstado estado={entrega.estado} />
                    </Cartao>
                    <Cartao className="flex flex-col gap-3 p-4">
                      <h2 id="acoes" className="text-xl font-medium">
                        Ações
                      </h2>
                      <Acoes
                        entrega={entrega}
                        usuario={usuario}
                        onDecidida={(decisao) => setDecisaoTomada({ decisao, usuarioId: usuario.id })}
                        onRegistrar={(botao) => {
                          gatilho.current = botao
                          setPainelAberto(true)
                        }}
                      />
                    </Cartao>
                  </aside>
                </div>
                <RegistrarEvidencia
                  entrega={entrega}
                  aberto={painelAberto && usuario.papel === 'Pesquisador' && ACOES_POR_ESTADO[entrega.estado].pesquisadorRegistra}
                  onFechar={() => setPainelAberto(false)}
                  onRegistrada={() => setDecisaoTomada({ decisao: 'evidencia', usuarioId: usuario.id })}
                  devolverFoco={() => gatilho.current?.focus()}
                />
              </>
            )
          }}
        </PorConsulta>
      )}
    </PorConsulta>
  )
}

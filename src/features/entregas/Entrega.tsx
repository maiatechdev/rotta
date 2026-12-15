import { Aviso } from '@/components/Aviso'
import { Botao } from '@/components/Botao'
import { ItemComentario } from '@/components/ItemComentario'
import { ItemEvidencia } from '@/components/ItemEvidencia'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { ColunaLateral } from '@/components/ColunaLateral'
import { DataPrazo } from '@/components/DataPrazo'
import { PorConsulta, VazioSecao } from '@/components/EstadoTela'
import { ItemLista, Lista } from '@/components/Lista'
import { Passos } from '@/components/Passos'
import { Secao } from '@/components/Secao'
import { SeloEntrega } from '@/components/SeloEntrega'
import { TextoSecundario } from '@/components/TextoSecundario'
import { Trilha } from '@/components/Trilha'
import { ACOES_POR_ESTADO, atrasoNoSelo, passosDaEntrega } from '@/domain/estados'
import type { Entrega as EntregaTipo, Evidencia, Pessoa, ProjetoDetalhe } from '@/domain/tipos'
import { useEntrega, useProjeto } from '@/features/projetos/consultas'
import { useHoje, useSessao } from '@/features/sessao/sessao'
import { formatarData } from '@/lib/datas'
import { caminhoProjeto } from '@/lib/rotas'
import { useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { DecisaoDaEmpresa } from './DecisaoDaEmpresa'
import { NovoComentario } from './NovoComentario'
import { RegistrarEvidencia } from './RegistrarEvidencia'
import { VerEvidencia } from './VerEvidencia'
import { useNomes } from '@/lib/pessoas'
import { useTituloAba } from '@/lib/useTituloAba'

function Evidencias({ entrega }: { entrega: EntregaTipo }) {
  const { primeiroNome } = useNomes()
  const [aberta, setAberta] = useState<Evidencia | null>(null)
  const gatilho = useRef<HTMLElement | null>(null)
  if (entrega.evidencias.length === 0) {
    return <VazioSecao>Nenhuma evidência ainda. O responsável registra a prova da entrega por aqui.</VazioSecao>
  }
  return (
    <>
      <Lista>
        {entrega.evidencias.map((ev) => (
          <ItemEvidencia
            key={ev.id}
            evidencia={ev}
            autor={primeiroNome(ev.enviadaPor)}
            onAbrir={(botao) => {
              gatilho.current = botao
              setAberta(ev)
            }}
          />
        ))}
      </Lista>
      <VerEvidencia evidencia={aberta} onFechar={() => setAberta(null)} devolverFoco={() => gatilho.current?.focus()} />
    </>
  )
}

function Comentarios({ entrega }: { entrega: EntregaTipo }) {
  const { nomeDe } = useNomes()
  return (
    <>
      {entrega.comentarios.length === 0 ? (
        <VazioSecao>Nenhum comentário ainda.</VazioSecao>
      ) : (
        <Lista>
          {entrega.comentarios.map((c) => (
            <ItemComentario key={c.id} autor={nomeDe(c.autorId)} data={c.criadoEm} texto={c.texto} />
          ))}
        </Lista>
      )}
      <NovoComentario key={entrega.id} entregaId={entrega.id} />
    </>
  )
}

function HistoricoDaEntrega({ projeto, entregaId }: { projeto: ProjetoDetalhe; entregaId: string }) {
  const eventos = projeto.historico.filter((h) => h.entregaId === entregaId)
  if (eventos.length === 0) return <VazioSecao>Nada registrado ainda.</VazioSecao>
  return (
    <Lista>
      {eventos.map((ev) => (
        <ItemLista key={ev.id} disposicao="linha">
          <span>{ev.texto}</span>
          <TextoSecundario as="span" tamanho="pequeno" numeros className="shrink-0">
            <time dateTime={ev.em}>{formatarData(ev.em)}</time>
          </TextoSecundario>
        </ItemLista>
      ))}
    </Lista>
  )
}

type Decisao = 'aprovar' | 'devolver' | 'evidencia'
type Retorno = Decisao | null

/** Aviso do que acabou de acontecer: a mudança precisa ser visível na hora. */
function AvisoDeRetorno({ retorno, entrega, projeto }: { retorno: Retorno; entrega: EntregaTipo; projeto: ProjetoDetalhe }) {
  const { primeiroNome } = useNomes()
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
  return <Aviso>{texto}</Aviso>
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
      <DecisaoDaEmpresa entrega={entrega} onDecidida={onDecidida} />
    ) : (
      <VazioSecao>{entrega.estado === 'Aprovada' ? 'Você já aprovou esta entrega.' : 'Esta entrega ainda não foi enviada para a sua aprovação.'}</VazioSecao>
    )
  }
  if (usuario.papel === 'Pesquisador') {
    return permitido.pesquisadorRegistra ? (
      <>
        <VazioSecao>
          {entrega.estado === 'Devolvida'
            ? 'A empresa devolveu esta entrega. Leia o comentário e envie uma nova evidência.'
            : 'Registre a evidência quando a entrega estiver pronta.'}
        </VazioSecao>
        <Botao variante="primario" onClick={(e) => onRegistrar(e.currentTarget)}>
          Registrar evidência
        </Botao>
      </>
    ) : (
      <VazioSecao>{entrega.estado === 'Aprovada' ? 'Entrega aprovada pela empresa.' : 'Aguardando a decisão da empresa parceira.'}</VazioSecao>
    )
  }
  return <VazioSecao>A aprovação desta entrega é da empresa parceira. A gestão acompanha por aqui.</VazioSecao>
}

export function Entrega() {
  const hoje = useHoje()
  const { nomeDe } = useNomes()
  const { projetoId = '', entregaId = '' } = useParams()
  const { usuario } = useSessao()
  const consultaEntrega = useEntrega(entregaId)
  const consultaProjeto = useProjeto(projetoId)
  useTituloAba(consultaEntrega.data?.titulo)
  const [decisaoTomada, setDecisaoTomada] = useState<{ decisao: Decisao; usuarioId: string } | null>(null)
  // A lista do pesquisador abre a entrega já com o painel de registro (?registrar=1).
  const [painelAberto, setPainelAberto] = useState(() => new URLSearchParams(window.location.search).get('registrar') === '1')
  const gatilho = useRef<HTMLElement | null>(null)

  if (!usuario) return null
  // O aviso vale só para quem tomou a decisão: trocar de papel na demonstração o esconde.
  const retorno: Retorno = decisaoTomada?.usuarioId === usuario.id ? decisaoTomada.decisao : null

  return (
    <PorConsulta tituloDePagina recurso="a entrega" consulta={consultaEntrega} estadoVazio={{ titulo: '', orientacao: '' }} contexto={<Trilha itens={[{ rotulo: 'Projetos', para: '/projetos' }]} />}>
      {(entrega) => (
        <PorConsulta tituloDePagina recurso="o projeto desta entrega" consulta={consultaProjeto} estadoVazio={{ titulo: '', orientacao: '' }} contexto={<Trilha itens={[{ rotulo: 'Projetos', para: '/projetos' }]} />}>
          {(projeto) => {
            const marco = projeto.marcos.find((m) => m.id === entrega.marcoId)
            return (
              <>
                <Trilha
                  itens={[
                    { rotulo: 'Projetos', para: '/projetos' },
                    { rotulo: projeto.nome, para: caminhoProjeto(projeto.id) },
                  ]}
                />
                <CabecalhoPagina
                  titulo={entrega.titulo}
                  descricao={
                    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
                      <SeloEntrega entrega={entrega} />
                      <span>Responsável: {nomeDe(entrega.responsavelId)}</span>
                      <DataPrazo data={entrega.prazo} emLinha prefixo="Prazo: " peso="normal" relativo={entrega.estado !== 'Aprovada' && !atrasoNoSelo(entrega, hoje)} />
                      {marco && (
                        <span>
                          Marco {marco.ordem}: {marco.titulo}
                        </span>
                      )}
                    </span>
                  }
                />
                <AvisoDeRetorno retorno={retorno} entrega={entrega} projeto={projeto} />
                <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-6 max-lg:grid-cols-1">
                  <div className="flex flex-col gap-6">
                    <Secao id="descricao" titulo="Descrição">
                      {entrega.descricao ? <p className="m-0 max-w-prose">{entrega.descricao}</p> : <VazioSecao>Esta entrega não tem descrição.</VazioSecao>}
                    </Secao>
                    <Secao id="evidencias" titulo="Evidências">
                      <Evidencias entrega={entrega} />
                    </Secao>
                    <Secao id="comentarios" titulo="Comentários">
                      <Comentarios entrega={entrega} />
                    </Secao>
                    <Secao id="historico" titulo="Histórico">
                      <HistoricoDaEntrega projeto={projeto} entregaId={entrega.id} />
                    </Secao>
                  </div>
                  <ColunaLateral rotulo="Etapas e ações">
                    <Secao id="acoes" titulo="Ações">
                      <Acoes
                        entrega={entrega}
                        usuario={usuario}
                        onDecidida={(decisao) => setDecisaoTomada({ decisao, usuarioId: usuario.id })}
                        onRegistrar={(botao) => {
                          gatilho.current = botao
                          setPainelAberto(true)
                        }}
                      />
                    </Secao>
                    <Secao id="etapas" titulo="Etapas da entrega">
                      <Passos rotulo="Etapas da entrega" passos={passosDaEntrega(entrega.estado)} />
                    </Secao>
                  </ColunaLateral>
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

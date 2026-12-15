import { Abas } from '@/components/Abas'
import { Botao, classesBotao } from '@/components/Botao'
import { CabecalhoProjeto } from '@/components/CabecalhoProjeto'
import { CartaoEntrega } from '@/components/CartaoEntrega'
import { PorConsulta, VazioSecao } from '@/components/EstadoTela'
import { ItemLista, Lista } from '@/components/Lista'
import { ListaAprovacoes } from '@/components/ListaAprovacoes'
import { LinkTexto } from '@/components/LinkTexto'
import { RotaDeMarcos } from '@/components/RotaDeMarcos'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { Trilha } from '@/components/Trilha'
import { TabelaEntregas } from '@/components/TabelaEntregas'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import { estaAtrasada } from '@/domain/estados'
import type { DataISO, EstadoEntrega, MarcoDetalhe, Papel, Pessoa, ProjetoDetalhe } from '@/domain/tipos'
import { useHoje, useSessao } from '@/features/sessao/sessao'
import { formatarData, prazoRelativo } from '@/lib/datas'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { caminhoEntrega, caminhoProjeto } from '@/lib/rotas'
import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useProjeto } from './consultas'
import { NovaEntrega } from './NovaEntrega'
import { useNomes } from '@/lib/pessoas'
import { useTituloAba } from '@/lib/useTituloAba'

const ABAS = ['marcos', 'entregas', 'participantes', 'historico'] as const
const COLUNAS: EstadoEntrega[] = ['Planejada', 'Em execução', 'Aguardando aprovação', 'Devolvida', 'Aprovada']

/**
 * Marco que mais pede atenção. Para a empresa, o que tem entrega aguardando a aprovação dela;
 * para os demais, o que tem entrega atrasada. Senão, o primeiro em execução.
 */
function marcoInicial(marcos: MarcoDetalhe[], papel: Papel, historico: ProjetoDetalhe['historico'], hoje: DataISO): string {
  if (papel === 'RepresentanteEmpresa') {
    const aguardando = marcos.find((m) => m.entregas.some((e) => e.estado === 'Aguardando aprovação'))
    if (aguardando) return aguardando.id
  }
  const comAtraso = marcos.find((m) => m.entregas.some((e) => estaAtrasada(e, hoje)))
  // Sem atraso, abre onde algo acabou de acontecer: depois de uma aprovação, é o marco que avançou.
  const ultimaEntrega = historico.find((h) => h.entregaId)?.entregaId
  const comNovidade = marcos.find((m) => m.entregas.some((e) => e.id === ultimaEntrega))
  return (comAtraso ?? comNovidade ?? marcos.find((m) => m.estado === 'Em execução') ?? marcos[0])?.id ?? ''
}

function EntregasDoMarco({ projeto, marco, usuario }: { projeto: ProjetoDetalhe; marco: MarcoDetalhe; usuario: Pessoa }) {
  const [criando, setCriando] = useState(false)
  const gatilho = useRef<HTMLButtonElement>(null)
  const gestora = usuario.papel === 'GestorPMO'
  return (
    <section aria-labelledby="entregas-do-marco">
      <TituloSecao
        id="entregas-do-marco"
        espaco="medio"
        acoes={
          gestora && (
            <Botao ref={gatilho} onClick={() => setCriando(true)}>
              <Plus aria-hidden size={16} strokeWidth={1.75} />
              Nova entrega
            </Botao>
          )
        }
      >
        Entregas do marco {marco.ordem}
      </TituloSecao>
      {gestora && <NovaEntrega projeto={projeto} marco={marco} aberto={criando} onFechar={() => setCriando(false)} devolverFoco={() => gatilho.current?.focus()} />}
      {marco.entregas.length === 0 ? (
        <VazioSecao>
          {gestora
            ? 'Este marco ainda não tem entregas. Use "Nova entrega" para cadastrar o que precisa ser produzido.'
            : 'Este marco ainda não tem entregas. A gestão do PMO cadastra o que precisa ser produzido.'}
        </VazioSecao>
      ) : (
        <TabelaEntregas
          legenda={`Entregas do marco ${marco.ordem}, ${marco.titulo}`}
          itens={marco.entregas.map((e) => ({ ...e, evidencias: e.evidencias.length }))}
          colunas={['responsavel', 'prazo', 'evidencias', 'estado']}
          usuarioId={usuario.id}
        />
      )}
    </section>
  )
}

function AbaMarcos({ projeto, usuario }: { projeto: ProjetoDetalhe; usuario: Pessoa }) {
  const hoje = useHoje()
  const [busca, setBusca] = useSearchParams()
  const marcoId = busca.get('marco') ?? marcoInicial(projeto.marcos, usuario.papel, projeto.historico, hoje)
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
          hoje={hoje}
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
  const { primeiroNome } = useNomes()
  const todas = projeto.marcos.flatMap((m) => m.entregas)
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[960px] grid-cols-5 gap-3">
        {COLUNAS.map((estado) => {
          const doEstado = todas.filter((e) => e.estado === estado)
          return (
            <section key={estado} aria-label={`${estado}, ${doEstado.length}`} className="flex flex-col gap-2">
              <TituloSecao tamanho="coluna" contagem={doEstado.length}>
                {estado}
              </TituloSecao>
              {doEstado.length === 0 && <TextoSecundario as="p" tamanho="pequeno">Nenhuma entrega.</TextoSecundario>}
              {doEstado.map((entrega) => (
                <CartaoEntrega key={entrega.id} entrega={entrega} responsavel={primeiroNome(entrega.responsavelId)} />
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
            <Td forte>{p.nome}</Td>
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
    return <VazioSecao>Nada registrado ainda. As aprovações, devoluções e envios aparecem aqui.</VazioSecao>
  }
  return (
    <Lista variante="cartao">
      {projeto.historico.map((evento) => (
        <ItemLista key={evento.id} disposicao="linha">
          <span>
            {evento.entregaId ? (
              <LinkTexto to={caminhoEntrega({ projetoId: projeto.id, id: evento.entregaId })} tom="herdado">
                {evento.texto}
              </LinkTexto>
            ) : (
              evento.texto
            )}
          </span>
          <TextoSecundario as="span" tamanho="pequeno" numeros className="shrink-0">
            <time dateTime={evento.em}>{formatarData(evento.em)}</time>
          </TextoSecundario>
        </ItemLista>
      ))}
    </Lista>
  )
}

function AprovacoesDoProjeto({ projeto }: { projeto: ProjetoDetalhe }) {
  const hoje = useHoje()
  const { primeiroNome } = useNomes()
  const itens = projeto.marcos.flatMap((marco) =>
    marco.entregas
      .filter((e) => e.estado === 'Aguardando aprovação')
      .map((entrega) => {
        const ultima = entrega.evidencias.at(-1)
        return {
          ...entrega,
          contexto: `Marco ${marco.ordem} · ${primeiroNome(entrega.responsavelId)} enviou ${ultima ? formatarData(ultima.enviadaEm) : 'a evidência'} · prazo ${formatarData(entrega.prazo)} (${prazoRelativo(entrega.prazo, hoje, 'atrasada')})`,
        }
      }),
  )
  return (
    <div className="mb-6">
      <ListaAprovacoes id="aguardando" itens={itens} />
    </div>
  )
}

export function Workspace() {
  const { projetoId = '' } = useParams()
  const { usuario } = useSessao()
  const [busca, setBusca] = useSearchParams()
  const consulta = useProjeto(projetoId)
  useTituloAba(consulta.data?.nome)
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
      contexto={<Trilha itens={[{ rotulo: 'Projetos', para: '/projetos' }]} />}
      consulta={consulta}
      vazio={(p) => p.marcos.length === 0}
      estadoVazio={{
        titulo: 'Este projeto ainda não tem marcos',
        orientacao: 'Os marcos do plano de trabalho são definidos na criação do projeto.',
      }}
    >
      {(projeto) => (
        <>
          <CabecalhoProjeto
            projeto={projeto}
            acoes={
              usuario.papel === 'GestorPMO' && (
                <Link to={`${caminhoProjeto(projeto.id)}/relatorio`} className={classesBotao('secundario')}>
                  Relatório do período
                </Link>
              )
            }
          />
          {usuario.papel === 'RepresentanteEmpresa' && <AprovacoesDoProjeto projeto={projeto} />}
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

import { Aviso } from '@/components/Aviso'
import { Botao, classesBotao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { DataPrazo } from '@/components/DataPrazo'
import { EscalaTRL } from '@/components/EscalaTRL'
import { PorConsulta, VazioSecao } from '@/components/EstadoTela'
import { ListaAprovacoes } from '@/components/ListaAprovacoes'
import { LinkTexto } from '@/components/LinkTexto'
import { TituloNumerico } from '@/components/NumeroDestaque'
import { PilhaSelos } from '@/components/PilhaSelos'
import { Recolhivel } from '@/components/Recolhivel'
import { SegmentosChevron } from '@/components/SegmentosChevron'
import { Selecao } from '@/components/Selecao'
import { SeloEstado } from '@/components/SeloEstado'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { TabelaEntregas } from '@/components/TabelaEntregas'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import { estaAtrasada } from '@/domain/estados'
import type { EntregaPessoal, Financiador, ProjetoResumo, StatusProjeto } from '@/domain/tipos'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { caminhoEntrega, caminhoProjeto } from '@/lib/rotas'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useMinhasEntregas, useProjetos } from './consultas'

const FINANCIADORES: readonly Financiador[] = ['EMBRAPII', 'ANP', 'Genérico']
const STATUS: readonly StatusProjeto[] = ['Planejado', 'Em execução', 'Concluindo', 'Concluído']

function valorValido<T extends string>(opcoes: readonly T[], valor: string | null): T | undefined {
  return opcoes.find((o) => o === valor)
}

function LinhaProjeto({ projeto, daEmpresa }: { projeto: ProjetoResumo; daEmpresa: boolean }) {
  const atrasadas = projeto.entregasAtrasadas
  const aguardando = projeto.aguardandoAprovacao
  return (
    <Linha>
      <Td className="min-w-48">
        <LinkTexto to={caminhoProjeto(projeto.id)} forte tom="herdado">
          {projeto.nome}
        </LinkTexto>
        <TextoSecundario>
          {projeto.financiador} · {projeto.empresaNome}
        </TextoSecundario>
        <span className="mt-2 inline-flex lg:hidden">
          <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} />
        </span>
      </Td>
      <Td semQuebra>
        <PilhaSelos>
          <SeloEstado estado={projeto.status} />
          {aguardando > 0 && <SeloEstado estado="Aguardando aprovação" rotulo={daEmpresa ? `${aguardando} aguardando sua aprovação` : `${aguardando} aguardando aprovação`} />}
          {atrasadas > 0 && <SeloEstado estado="Atrasada" rotulo={`${atrasadas} ${atrasadas === 1 ? 'entrega atrasada' : 'entregas atrasadas'}`} />}
        </PilhaSelos>
      </Td>
      <Td semQuebra className="max-lg:hidden">
        <EscalaTRL atual={projeto.trlAtual} meta={projeto.trlMeta} />
      </Td>
      <Td className="min-w-28 max-lg:hidden">
        <TextoSecundario numeros tom="principal" className="mb-1">
          {projeto.marcosConcluidos} de {projeto.totalMarcos} marcos
        </TextoSecundario>
        <SegmentosChevron valor={projeto.marcosConcluidos} total={projeto.totalMarcos} rotulo={`Marcos concluídos em ${projeto.nome}`} />
      </Td>
      <Td semQuebra>{projeto.proximoPrazo ? <DataPrazo data={projeto.proximoPrazo} /> : <TextoSecundario as="span" tamanho="corpo">Sem prazo aberto</TextoSecundario>}</Td>
    </Linha>
  )
}

const DESCRICAO_POR_PAPEL = {
  GestorPMO: 'Todos os projetos do instituto.',
  Pesquisador: 'Projetos em que você participa.',
  RepresentanteEmpresa: 'Projetos que a sua empresa contratou.',
} as const

/** O que pede ação agora: atrasada, devolvida ou já em execução. */
const pedeAcao = (e: EntregaPessoal) => e.estado !== 'Aguardando aprovação' && (e.estado !== 'Planejada' || estaAtrasada(e, HOJE_DEMO))

/** Home do pesquisador: o que fazer agora vem primeiro, com o registro a um clique. */
function SuasEntregas() {
  const consulta = useMinhasEntregas(true)
  if (consulta.isPending || consulta.isError) return null
  const agora = consulta.data.filter(pedeAcao)
  const depois = consulta.data.filter((e) => !pedeAcao(e))
  return (
    <section aria-labelledby="suas-entregas" className="mb-8">
      <TituloNumerico id="suas-entregas" valor={agora.length}>
        {agora.length === 1 ? 'entrega para fazer agora' : 'entregas para fazer agora'}
      </TituloNumerico>
      {agora.length === 0 ? (
        <VazioSecao>Nada pedindo ação. Quando uma entrega começar ou voltar da empresa, ela aparece aqui.</VazioSecao>
      ) : (
        <TabelaEntregas
          legenda="Entregas abertas com você"
          itens={agora}
          colunas={['estado', 'prazo', 'acao']}
          mostrarProjeto
          acao={(e) => (
            <Link to={`${caminhoEntrega(e)}?registrar=1`} className={classesBotao('primario')} aria-label={`Registrar evidência de ${e.titulo}`}>
              Registrar evidência
            </Link>
          )}
        />
      )}
      {depois.length > 0 && (
        <Recolhivel resumo={`Aguardando aprovação ou para depois (${depois.length})`}>
          <TabelaEntregas legenda="Entregas para depois" itens={depois} colunas={['estado', 'prazo']} mostrarProjeto />
        </Recolhivel>
      )}
    </section>
  )
}

/** Home da empresa: o que espera a decisão dela, de todos os projetos. */
function AguardandoVoce() {
  const consulta = useMinhasEntregas(true)
  if (consulta.isPending || consulta.isError) return null
  return (
    <div className="mb-8">
      <ListaAprovacoes
        id="aguardando-voce"
        itens={consulta.data.map((e) => ({ ...e, contexto: `${e.projetoNome} · prazo ${formatarData(e.prazo)} (${prazoRelativo(e.prazo, HOJE_DEMO, 'venceu')})` }))}
      />
    </div>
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
      <CabecalhoPagina titulo="Projetos" descricao={usuario ? DESCRICAO_POR_PAPEL[usuario.papel] : undefined} acoes={ehGestora ? novoProjeto : undefined} />

      {criado && <Aviso>Projeto "{criado}" criado. O convite foi enviado à empresa parceira.</Aviso>}

      {usuario?.papel === 'Pesquisador' && <SuasEntregas />}
      {usuario?.papel === 'RepresentanteEmpresa' && <AguardandoVoce />}
      {usuario?.papel !== 'GestorPMO' && <TituloSecao espaco="longo">Seus projetos</TituloSecao>}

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
            <TextoSecundario as="p" tamanho="pequeno" className="mb-2">
              <span role="status">
                {projetos.length} {projetos.length === 1 ? 'projeto' : 'projetos'}
              </span>
            </TextoSecundario>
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

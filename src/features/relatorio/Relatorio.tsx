import { BlocoAssinatura } from '@/components/BlocoAssinatura'
import { Botao } from '@/components/Botao'
import { CabecalhoDocumento } from '@/components/CabecalhoDocumento'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { DataPrazo } from '@/components/DataPrazo'
import { FolhaDocumento } from '@/components/FolhaDocumento'
import { PorConsulta } from '@/components/EstadoTela'
import { ItemLista, Lista } from '@/components/Lista'
import { ResumoNumeros } from '@/components/ResumoNumeros'
import { SeloEntrega } from '@/components/SeloEntrega'
import { SeloEstado } from '@/components/SeloEstado'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import { Trilha } from '@/components/Trilha'
import { entraNoPeriodo, estadoDoMarco, estaAtrasada } from '@/domain/estados'
import type { Entrega, MarcoDetalhe, ProjetoDetalhe } from '@/domain/tipos'
import { useProjeto } from '@/features/projetos/consultas'
import { adicionarMeses, diasEntre, formatarData } from '@/lib/datas'
import { formatarTamanho } from '@/lib/formato'
import { caminhoProjeto } from '@/lib/rotas'
import { Printer } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useHoje } from '@/features/sessao/sessao'
import { useNomes } from '@/lib/pessoas'
import { useTituloAba } from '@/lib/useTituloAba'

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
  const hoje = useHoje()
  const entregas = projeto.marcos.flatMap((m) => m.entregas)
  const evidencias = entregas.reduce((total, e) => total + e.evidencias.length, 0)
  return (
    <ResumoNumeros
      itens={[
        { rotulo: 'Entregas aprovadas', valor: `${entregas.filter((e) => e.estado === 'Aprovada').length} de ${entregas.length}` },
        { rotulo: 'Evidências registradas', valor: String(evidencias) },
        { rotulo: 'Marcos concluídos', valor: `${projeto.marcos.filter((m) => estadoDoMarco(m.entregas) === 'Concluído').length} de ${projeto.marcos.length}` },
        { rotulo: 'Entregas atrasadas', valor: String(entregas.filter((e) => estaAtrasada(e, hoje)).length) },
        { rotulo: 'Aprovadas após o prazo', valor: String(entregas.filter((e) => diasAposOPrazo(e) > 0).length) },
      ]}
    />
  )
}

function Evidencias({ entrega, codigos }: { entrega: Entrega; codigos: Map<string, string> }) {
  if (entrega.evidencias.length === 0) {
    return <TextoSecundario as="span" tamanho="corpo">Sem evidência registrada</TextoSecundario>
  }
  return (
    <Lista variante="simples">
      {entrega.evidencias.map((ev) => (
        <ItemLista key={ev.id}>
          <TextoSecundario as="span" numeros tom="principal" className="mr-1">
            {codigos.get(ev.id)}
          </TextoSecundario>
          {ev.nomeArquivo}{' '}
          <TextoSecundario as="span" numeros>
            {formatarTamanho(ev.tamanhoKb)} · enviada em {formatarData(ev.enviadaEm)}
          </TextoSecundario>
        </ItemLista>
      ))}
    </Lista>
  )
}

function Aprovacao({ entrega }: { entrega: Entrega }) {
  const hoje = useHoje()
  const { primeiroNome } = useNomes()
  if (entrega.aprovacao) {
    const atraso = diasAposOPrazo(entrega)
    return (
      <BlocoAssinatura>
        Aprovada por {primeiroNome(entrega.aprovacao.porId)}
        <TextoSecundario numeros>{formatarData(entrega.aprovacao.em)}</TextoSecundario>
        {atraso > 0 && (
          <TextoSecundario tom="atrasado">
            {atraso} {atraso === 1 ? 'dia' : 'dias'} após o prazo
          </TextoSecundario>
        )}
      </BlocoAssinatura>
    )
  }
  if (entrega.estado === 'Devolvida') {
    const devolucao = entrega.devolucao
    return (
      <>
        Devolvida
        {devolucao && (
          <TextoSecundario>
            {primeiroNome(devolucao.porId)}, em {formatarData(devolucao.em)}: {devolucao.motivo}
          </TextoSecundario>
        )}
      </>
    )
  }
  const texto = entrega.estado === 'Aguardando aprovação' ? 'Aguardando decisão da empresa' : estaAtrasada(entrega, hoje) ? 'Pendente, prazo vencido' : 'Pendente'
  return (
    <TextoSecundario as="span" tamanho="corpo">
      {texto}
    </TextoSecundario>
  )
}

function SecaoMarco({ marco, codigos }: { marco: MarcoDetalhe; codigos: Map<string, string> }) {
  const { primeiroNome } = useNomes()
  return (
    <section aria-labelledby={`marco-${marco.id}`} className="break-inside-avoid-page">
      <TituloSecao id={`marco-${marco.id}`} espaco="curto" complemento={<SeloEstado estado={marco.estado} />}>
        Marco {marco.ordem}: {marco.titulo}
      </TituloSecao>
      <TextoSecundario as="p" tamanho="pequeno" className="mb-2">
        Prazo do marco: <DataPrazo data={marco.prazo} relativo={false} peso="normal" />
      </TextoSecundario>
      <Tabela variante="documento" legenda={`Entregas do marco ${marco.ordem}`} rotuloRegiao={`Tabela de entregas do marco ${marco.ordem}`} larguras={['24%', '11%', '23%', '26%', '16%']}>
        <Cabeca>
          <Th>Entrega</Th>
          <Th>Prazo</Th>
          <Th>Estado</Th>
          <Th>Evidências</Th>
          <Th>Aprovação da empresa</Th>
        </Cabeca>
        <tbody>
          {marco.entregas.map((entrega) => (
            <Linha key={entrega.id}>
              <Td forte>
                {entrega.titulo}
                <TextoSecundario>Responsável: {primeiroNome(entrega.responsavelId)}</TextoSecundario>
              </Td>
              <Td semQuebra>
                <DataPrazo data={entrega.prazo} relativo={false} peso="normal" />
              </Td>
              <Td>
                <SeloEntrega entrega={entrega} rotuloAtraso="simples" />
              </Td>
              <Td larga="Evidências">
                <Evidencias entrega={entrega} codigos={codigos} />
              </Td>
              <Td larga="Aprovação da empresa">
                <Aprovacao entrega={entrega} />
              </Td>
            </Linha>
          ))}
        </tbody>
      </Tabela>
    </section>
  )
}

function Pendencias({ projeto }: { projeto: ProjetoDetalhe }) {
  const abertas = projeto.marcos.flatMap((m) => m.entregas).filter((e) => e.estado !== 'Aprovada')
  if (abertas.length === 0) return null
  const semEvidencia = abertas.filter((e) => e.evidencias.length === 0).length
  return (
    <section aria-labelledby="pendencias">
      <TituloSecao id="pendencias" espaco="curto">
        Pendências para a prestação de contas
      </TituloSecao>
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
      <TituloSecao id="proximos-periodos" espaco="curto">
        Próximos períodos
      </TituloSecao>
      <Lista variante="densa">
        {marcos.flatMap((m) =>
          m.entregas.map((e) => (
            <ItemLista key={e.id} disposicao="par">
              <span>
                Marco {m.ordem}: {e.titulo}
              </span>
              <TextoSecundario as="span" tamanho="pequeno" numeros>
                prazo {formatarData(e.prazo)}
              </TextoSecundario>
            </ItemLista>
          )),
        )}
      </Lista>
    </section>
  )
}

export function Relatorio() {
  const hoje = useHoje()
  const { projetoId = '' } = useParams()
  const consulta = useProjeto(projetoId)
  useTituloAba(consulta.data ? `Relatório · ${consulta.data.nome}` : 'Relatório do período')

  return (
    <PorConsulta
      recurso="o relatório"
      contexto={
        <>
          <Trilha itens={[{ rotulo: 'Projetos', para: '/projetos' }, { rotulo: 'Projeto', para: caminhoProjeto(projetoId) }]} />
          <CabecalhoPagina titulo="Relatório do período" />
        </>
      }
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
          projeto.marcos.flatMap((m) => m.entregas.flatMap((e) => e.evidencias)).map((ev, i) => [ev.id, `E-${String(i + 1).padStart(2, '0')}`] as const),
        )
        return (
          <>
            <div className="print:hidden">
              <Trilha
                itens={[
                  { rotulo: 'Projetos', para: '/projetos' },
                  { rotulo: projeto.nome, para: caminhoProjeto(projeto.id) },
                ]}
              />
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

            <FolhaDocumento rotulo="Relatório do período">
              <CabecalhoDocumento
                origem={`Instituto de Tecnologia Exemplo · Relatório do período para ${projeto.financiador}`}
                titulo={projeto.nome}
                codigo={`${projeto.id.slice(0, 3).toUpperCase()}-${projeto.inicio.slice(0, 4)}`}
                geradoEm={formatarData(hoje)}
                dados={
                  <>
                    Empresa parceira: {projeto.empresaNome} · Período:{' '}
                    <TextoSecundario as="span" tamanho="corpo" tom="principal" numeros>
                      {formatarData(periodo.inicio)} a {formatarData(periodo.fim)}
                    </TextoSecundario>{' '}
                    · TRL {projeto.trlAtual}, meta {projeto.trlMeta}
                  </>
                }
              />
              <Resumo projeto={doPeriodo} />
              {doPeriodo.marcos.map((marco) => (
                <SecaoMarco key={marco.id} marco={marco} codigos={codigos} />
              ))}
              <Pendencias projeto={doPeriodo} />
              <ProximosPeriodos marcos={separar(false)} />
            </FolhaDocumento>
          </>
        )
      }}
    </PorConsulta>
  )
}

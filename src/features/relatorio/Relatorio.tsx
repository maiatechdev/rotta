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
import { estaAtrasada } from '@/domain/estados'
import type { Entrega, MarcoDetalhe, Relatorio as DadosRelatorio } from '@/domain/tipos'
import { useRelatorio } from '@/features/projetos/consultas'
import { diasEntre, formatarData } from '@/lib/datas'
import { formatarTamanho } from '@/lib/formato'
import { caminhoProjeto } from '@/lib/rotas'
import { Printer } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useHoje } from '@/features/sessao/sessao'
import { useNomes } from '@/lib/pessoas'
import { useTituloAba } from '@/lib/useTituloAba'

/** Dias entre o prazo e a aprovação. Zero ou menos quando foi no prazo ou não foi aprovada. */
function diasAposOPrazo(entrega: Entrega): number {
  return entrega.aprovacao ? diasEntre(entrega.prazo, entrega.aprovacao.em) : 0
}

/** Os números vêm do servidor, só das entregas que entram no período. */
function Resumo({ resumo }: { resumo: DadosRelatorio['resumo'] }) {
  return (
    <ResumoNumeros
      itens={[
        { rotulo: 'Entregas aprovadas', valor: `${resumo.entregasAprovadas} de ${resumo.totalEntregas}` },
        { rotulo: 'Evidências registradas', valor: String(resumo.evidencias) },
        { rotulo: 'Marcos concluídos', valor: `${resumo.marcosConcluidos} de ${resumo.totalMarcos}` },
        { rotulo: 'Entregas atrasadas', valor: String(resumo.entregasAtrasadas) },
        { rotulo: 'Aprovadas após o prazo', valor: String(resumo.aprovadasAposPrazo) },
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

function Pendencias({ pendencias }: { pendencias: DadosRelatorio['pendencias'] }) {
  const { naoAprovadas, semEvidencia } = pendencias
  if (naoAprovadas === 0) return null
  return (
    <section aria-labelledby="pendencias">
      <TituloSecao id="pendencias" espaco="curto">
        Pendências para a prestação de contas
      </TituloSecao>
      <p className="m-0">
        {naoAprovadas} {naoAprovadas === 1 ? 'entrega ainda não foi aprovada' : 'entregas ainda não foram aprovadas'}
        {semEvidencia > 0 && `; ${semEvidencia} ${semEvidencia === 1 ? 'está' : 'estão'} sem evidência registrada`}.
      </p>
    </section>
  )
}

/** O que ainda não entra neste período aparece à parte, sem contar como pendência. */
function ProximosPeriodos({ entregas }: { entregas: DadosRelatorio['proximosPeriodos'] }) {
  if (entregas.length === 0) return null
  return (
    <section aria-labelledby="proximos-periodos" className="break-inside-avoid-page">
      <TituloSecao id="proximos-periodos" espaco="curto">
        Próximos períodos
      </TituloSecao>
      <Lista variante="densa">
        {entregas.map((e) => (
          <ItemLista key={e.id} disposicao="par">
            <span>
              Marco {e.marcoOrdem}: {e.titulo}
            </span>
            <TextoSecundario as="span" tamanho="pequeno" numeros>
              prazo {formatarData(e.prazo)}
            </TextoSecundario>
          </ItemLista>
        ))}
      </Lista>
    </section>
  )
}

export function Relatorio() {
  const { projetoId = '' } = useParams()
  const consulta = useRelatorio(projetoId)
  useTituloAba(consulta.data ? `Relatório · ${consulta.data.projeto.nome}` : 'Relatório do período')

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
      vazio={(r) => r.marcos.length === 0 && r.proximosPeriodos.length === 0}
      estadoVazio={{
        titulo: 'Sem entregas para o relatório',
        orientacao: 'O relatório sai das entregas e evidências registradas. Registre as primeiras entregas do projeto.',
      }}
    >
      {(relatorio) => {
        const { projeto, periodo } = relatorio
        // Evidência sempre entra no período, então numerar as do relatório numera todas as do projeto.
        const codigos = new Map(
          relatorio.marcos.flatMap((m) => m.entregas.flatMap((e) => e.evidencias)).map((ev, i) => [ev.id, `E-${String(i + 1).padStart(2, '0')}`] as const),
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
                geradoEm={formatarData(relatorio.geradoEm)}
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
              <Resumo resumo={relatorio.resumo} />
              {relatorio.marcos.map((marco) => (
                <SecaoMarco key={marco.id} marco={marco} codigos={codigos} />
              ))}
              <Pendencias pendencias={relatorio.pendencias} />
              <ProximosPeriodos entregas={relatorio.proximosPeriodos} />
            </FolhaDocumento>
          </>
        )
      }}
    </PorConsulta>
  )
}

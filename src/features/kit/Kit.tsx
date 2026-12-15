import { Abas } from '@/components/Abas'
import { Aviso } from '@/components/Aviso'
import { Avatar } from '@/components/Avatar'
import { BarraProgresso } from '@/components/BarraProgresso'
import { BlocoAssinatura } from '@/components/BlocoAssinatura'
import { Botao, classesBotao } from '@/components/Botao'
import { CabecalhoDocumento } from '@/components/CabecalhoDocumento'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { CabecalhoProjeto } from '@/components/CabecalhoProjeto'
import { Campo } from '@/components/Campo'
import { CampoTexto } from '@/components/CampoTexto'
import { CampoUpload } from '@/components/CampoUpload'
import { Cartao } from '@/components/Cartao'
import { CartaoEntrega } from '@/components/CartaoEntrega'
import { CartaoOpcao } from '@/components/CartaoOpcao'
import { DataPrazo } from '@/components/DataPrazo'
import { Divisoria } from '@/components/Divisoria'
import { EscalaTRL } from '@/components/EscalaTRL'
import { Carregando, Erro, Vazio, VazioSecao } from '@/components/EstadoTela'
import { FaixaPrestacao } from '@/components/FaixaPrestacao'
import { FolhaDocumento } from '@/components/FolhaDocumento'
import { GrupoAvatares } from '@/components/GrupoAvatares'
import { GrupoCampos } from '@/components/GrupoCampos'
import { IdentidadePessoa } from '@/components/IdentidadePessoa'
import { ItemAtividade } from '@/components/ItemAtividade'
import { ItemComentario } from '@/components/ItemComentario'
import { ItemEvidencia } from '@/components/ItemEvidencia'
import { BotaoAtalho } from '@/components/BotaoAtalho'
import { ColunaLateral } from '@/components/ColunaLateral'
import { Confirmacao } from '@/components/Confirmacao'
import { PreVisualizacao } from '@/components/PreVisualizacao'
import { TituloPagina } from '@/components/TituloPagina'
import { ItemLista, Lista } from '@/components/Lista'
import { ListaAprovacoes } from '@/components/ListaAprovacoes'
import { ListaDefinicao } from '@/components/ListaDefinicao'
import { LinkTexto } from '@/components/LinkTexto'
import { MarcaChevron } from '@/components/MarcaChevron'
import { MensagemErro } from '@/components/MensagemErro'
import { TituloNumerico } from '@/components/NumeroDestaque'
import { PainelLateral } from '@/components/PainelLateral'
import { Passos } from '@/components/Passos'
import { StatusProjeto } from '@/components/StatusProjeto'
import { Recolhivel } from '@/components/Recolhivel'
import { ResumoNumeros } from '@/components/ResumoNumeros'
import { RotaDeMarcos } from '@/components/RotaDeMarcos'
import { Secao } from '@/components/Secao'
import { SegmentosChevron } from '@/components/SegmentosChevron'
import { Selecao } from '@/components/Selecao'
import { SeloEntrega } from '@/components/SeloEntrega'
import { SeloEstado, type EstadoSelo } from '@/components/SeloEstado'
import { Cabeca, Linha, LinhaGrupo, Tabela, Td, Th } from '@/components/Tabela'
import { TabelaEntregas, type ItemEntrega } from '@/components/TabelaEntregas'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import { Trilha } from '@/components/Trilha'
import { estadoDoMarco, passosDaEntrega } from '@/domain/estados'
import type { EstadoEntrega, MarcoDetalhe, ProjetoDetalhe } from '@/domain/tipos'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { ENTREGAS, HOJE_DEMO, MARCOS, PESSOAS } from '@/mocks/dados'
import { useState, type ReactNode } from 'react'
import { useTituloAba } from '@/lib/useTituloAba'

/* Dados de amostra: os mesmos fictícios da demonstração (seção 11 do CLAUDE.md). */
const marcos: MarcoDetalhe[] = MARCOS.filter((m) => m.projetoId === 'baterias').map((m) => {
  const entregas = ENTREGAS.filter((e) => e.marcoId === m.id)
  return { ...m, entregas, estado: estadoDoMarco(entregas) }
})
const entregasDoProjeto = ENTREGAS.filter((e) => e.projetoId === 'baterias')
const itensEntrega: ItemEntrega[] = entregasDoProjeto.slice(0, 4).map((e) => ({ ...e, evidencias: e.evidencias.length, projetoNome: 'Sistema de diagnóstico de baterias' }))
const projeto: ProjetoDetalhe = {
  id: 'baterias',
  nome: 'Sistema de diagnóstico de baterias para veículos elétricos',
  empresaId: 'emp-horizonte',
  empresaNome: 'Montadora Horizonte S.A.',
  financiador: 'EMBRAPII',
  status: 'Em execução',
  inicio: '2026-08-03',
  fim: '2027-07-30',
  trlAtual: 3,
  trlMeta: 6,
  proximaPrestacaoContas: '2027-01-31',
  participantesIds: ['marina', 'rafael', 'julia', 'carlos'],
  totalMarcos: 4,
  marcosConcluidos: 0,
  totalEntregas: 8,
  entregasAprovadas: 1,
  entregasAtrasadas: 1,
  aguardandoAprovacao: 1,
  proximoPrazo: '2026-11-27',
  marcos,
  participantes: PESSOAS.filter((p) => ['marina', 'rafael', 'julia', 'carlos'].includes(p.id)),
  historico: [],
}
const evidencia = entregasDoProjeto.flatMap((e) => e.evidencias)[0]!
const ESTADOS: EstadoSelo[] = ['Planejada', 'Em execução', 'Aguardando aprovação', 'Devolvida', 'Aprovada', 'Atrasada', 'Planejado', 'Concluindo', 'Concluído']
const ESTADOS_ENTREGA: EstadoEntrega[] = ['Planejada', 'Em execução', 'Aguardando aprovação', 'Devolvida', 'Aprovada']

/** Uma amostra nos dois temas, lado a lado. */
const IMAGEM_EXEMPLO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="#E2E8F0"/><path d="M20 100 L90 40 L140 80 L180 55 L220 100 Z" fill="#718096"/></svg>')}`

function Amostra({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-4 max-lg:grid-cols-1">
      {(['claro', 'escuro'] as const).map((tema) => (
        <div key={tema} data-tema={tema} className="min-w-0 rounded-md border border-line bg-surface p-4 text-ink">
          <TextoSecundario className="mb-3">Tema {tema}</TextoSecundario>
          <div className="flex flex-col items-start gap-3">{children}</div>
        </div>
      ))}
    </div>
  )
}

function Item({ id, nome, arquivo, nivel, children }: { id: string; nome: string; arquivo: string; nivel: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2 border-t border-line pt-6">
      <TituloSecao id={id} complemento={<TextoSecundario as="span">{nivel} · src/components/{arquivo}</TextoSecundario>}>
        {nome}
      </TituloSecao>
      <Amostra>{children}</Amostra>
    </section>
  )
}

function PainelDeExemplo() {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Botao onClick={() => setAberto(true)}>Abrir painel lateral</Botao>
      <PainelLateral aberto={aberto} onFechar={() => setAberto(false)} titulo="Registrar evidência" descricao="Painel de exemplo do kit.">
        <VazioSecao>Conteúdo do painel.</VazioSecao>
      </PainelLateral>
    </>
  )
}

const CICLO: EstadoEntrega[] = ['Planejada', 'Em execução', 'Aguardando aprovação', 'Aprovada']

/** Movimento de retorno: o selo, o passo atual e o aviso aparecem em fade quando o estado muda. */
function TrocaDeEstadoDeExemplo() {
  const [indice, setIndice] = useState(0)
  const estado = CICLO[indice] ?? 'Planejada'
  return (
    <>
      <Botao onClick={() => setIndice((i) => (i + 1) % CICLO.length)}>Avançar estado</Botao>
      <SeloEstado estado={estado} />
      <Passos rotulo="Passos de exemplo" passos={passosDaEntrega(estado)} />
      {indice > 0 && <Aviso key={indice}>Estado alterado para {estado}.</Aviso>}
    </>
  )
}

function AbasDeExemplo() {
  const [aba, setAba] = useState('marcos')
  return (
    <Abas
      rotulo="Abas de exemplo"
      valor={aba}
      onChange={setAba}
      abas={[
        { valor: 'marcos', rotulo: 'Marcos', conteudo: <VazioSecao>Conteúdo da aba Marcos.</VazioSecao> },
        { valor: 'entregas', rotulo: 'Entregas', conteudo: <VazioSecao>Conteúdo da aba Entregas.</VazioSecao> },
      ]}
    />
  )
}

/** Rota de desenvolvedor: cada componente com seus estados e variações, nos temas claro e escuro. */
export function Kit() {
  useTituloAba('Kit de componentes')
  const [arquivo, setArquivo] = useState<File | null>(null)
  return (
    <main className="mx-auto flex max-w-[1280px] flex-col gap-6 bg-surface p-6 text-ink">
      <CabecalhoPagina titulo="Kit de componentes" descricao="Só em desenvolvimento. Cada componente de src/components com estados e variações, nos dois temas." />

      <TituloSecao tamanho="subsecao">Fundamentos</TituloSecao>
      <Item id="tipografia" nome="Escala de tipografia" arquivo="../styles/index.css" nivel="Token">
        <span className="text-display font-bold leading-none">Display 48</span>
        <span className="text-titulo font-bold">Título 28</span>
        <span className="text-subtitulo font-medium">Subtítulo 20</span>
        <span className="text-corpo">Corpo 15</span>
        <span className="text-pequeno">Pequeno 13</span>
        <span className="text-rotulo font-semibold">Rótulo 12</span>
      </Item>

      <Item id="movimento" nome="Movimento de retorno" arquivo="../styles/index.css" nivel="Token">
        <TextoSecundario>Fade de 200 ms ao aparecer e 150 ms ao sair; cor em 150 ms no hover. Nada anima ao abrir a página.</TextoSecundario>
        <TrocaDeEstadoDeExemplo />
      </Item>

      <TituloSecao tamanho="subsecao">Átomos</TituloSecao>
      <Item id="botao" nome="Botao" arquivo="Botao.tsx" nivel="Átomo">
        <div className="flex flex-wrap gap-2">
          <Botao variante="primario">Aprovar entrega</Botao>
          <Botao>Devolver com comentário</Botao>
          <Botao variante="perigo">Remover</Botao>
          <Botao variante="texto">Limpar filtros</Botao>
          <Botao variante="primario" disabled>
            Enviando
          </Botao>
        </div>
      </Item>
      <Item id="botao-atalho" nome="BotaoAtalho" arquivo="BotaoAtalho.tsx" nivel="Átomo">
        <div className="w-full max-w-[400px]">
          <BotaoAtalho acao="Entrar como Rafael" detalhe="Pesquisador e líder técnico" />
        </div>
      </Item>
      <Item id="selo" nome="SeloEstado" arquivo="SeloEstado.tsx" nivel="Átomo">
        <div className="flex flex-wrap gap-2">
          {ESTADOS.map((e) => (
            <SeloEstado key={e} estado={e} />
          ))}
          <SeloEstado estado="Atrasada" rotulo="Atrasada há 4 dias" />
        </div>
      </Item>
      <Item id="link" nome="LinkTexto" arquivo="LinkTexto.tsx" nivel="Átomo">
        <LinkTexto to="/kit" forte>
          Plano de ensaios de bancada
        </LinkTexto>
        <LinkTexto to="/kit" tom="herdado">
          Carlos aprovou "Levantamento de requisitos da bateria"
        </LinkTexto>
      </Item>
      <Item id="texto" nome="TextoSecundario e MensagemErro" arquivo="TextoSecundario.tsx" nivel="Átomo">
        <TextoSecundario>Montadora Horizonte S.A.</TextoSecundario>
        <TextoSecundario tamanho="pequeno">Enviada por Júlia em 28/11/2026</TextoSecundario>
        <TextoSecundario tom="atrasado">1 entrega atrasada</TextoSecundario>
        <MensagemErro>Não foi possível enviar o arquivo. Ele precisa ter até 20 MB.</MensagemErro>
        <TextoSecundario as="p" numeros alinhar="fim">42 de 280</TextoSecundario>
      </Item>
      <Item id="titulo-pagina" nome="TituloPagina" arquivo="TituloPagina.tsx" nivel="Átomo">
        <TituloPagina>Entrar</TituloPagina>
      </Item>
      <Item id="data" nome="DataPrazo" arquivo="DataPrazo.tsx" nivel="Átomo">
        <div>
          <DataPrazo data="2026-12-11" />
        </div>
        <div>
          <DataPrazo data="2026-11-27" />
        </div>
        <DataPrazo data="2026-12-11" emLinha prefixo="Prazo: " peso="normal" />
      </Item>
      <Item id="avatar" nome="Avatar" arquivo="Avatar.tsx" nivel="Átomo">
        <div className="flex gap-2">
          <Avatar nome="Marina Duarte" organizacao="instituto" />
          <Avatar nome="Carlos Medeiros" organizacao="empresa" />
          <Avatar nome="Rafael Nogueira" organizacao="instituto" tamanho="pequeno" />
        </div>
      </Item>
      <Item id="progresso" nome="BarraProgresso, SegmentosChevron e EscalaTRL" arquivo="BarraProgresso.tsx" nivel="Átomo">
        <div className="w-60">
          <BarraProgresso valor={1} total={2} rotulo="Entregas aprovadas" />
        </div>
        <div className="w-60">
          <SegmentosChevron valor={1} total={4} rotulo="Marcos concluídos" />
        </div>
        <EscalaTRL atual={3} meta={6} />
      </Item>
      <Item id="marca" nome="MarcaChevron e Divisoria" arquivo="MarcaChevron.tsx" nivel="Átomo">
        <MarcaChevron />
        <Divisoria />
      </Item>
      <Item id="campos" nome="Campo, CampoTexto, Selecao e CampoUpload" arquivo="Campo.tsx" nivel="Átomo">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <Campo rotulo="Nome do projeto" placeholder="Sensor de vibração" />
          <Campo rotulo="E-mail" erro="Informe um e-mail válido, como nome@empresa.com.br." defaultValue="errado" />
          <CampoTexto rotulo="Descrição curta" ajuda="Até 280 caracteres." />
          <Selecao rotulo="Financiador" todos="Todos os financiadores" opcoes={['EMBRAPII', 'ANP', 'Genérico']} valor="" aoMudar={() => {}} />
          <CampoUpload rotulo="Arquivo" arquivo={arquivo} onChange={setArquivo} />
        </div>
      </Item>

      <TituloSecao tamanho="subsecao">Moléculas</TituloSecao>
      <Item id="selo-entrega" nome="SeloEntrega" arquivo="SeloEntrega.tsx" nivel="Molécula">
        {ESTADOS_ENTREGA.map((estado) => (
          <SeloEntrega key={estado} entrega={{ estado, prazo: '2026-12-20' }} />
        ))}
        <SeloEntrega entrega={{ estado: 'Em execução', prazo: '2026-11-27' }} />
      </Item>
      <Item id="status-projeto" nome="StatusProjeto" arquivo="StatusProjeto.tsx" nivel="Molécula">
        <StatusProjeto status="Em execução" atrasadas={1} aguardando={1} />
        <StatusProjeto status="Concluindo" atrasadas={0} aguardando={1} daEmpresa />
      </Item>
      <Item id="titulos" nome="TituloSecao, Secao, Trilha e TituloNumerico" arquivo="TituloSecao.tsx" nivel="Molécula">
        <Trilha itens={[{ rotulo: 'Projetos', para: '/kit' }, { rotulo: 'Sistema de diagnóstico de baterias' }]} />
        <TituloSecao contagem={6}>Membros</TituloSecao>
        <TituloSecao nivel={3} tamanho="subsecao" contagem={3}>
          Instituto de Tecnologia Exemplo
        </TituloSecao>
        <TituloSecao tamanho="rotulo">Atalhos da demonstração</TituloSecao>
        <TituloSecao acoes={<Botao>Nova entrega</Botao>}>Entregas do marco 2</TituloSecao>
        <Secao id="secao-exemplo" titulo="Descrição">
          <p className="m-0">Bancada com fonte programável e câmara térmica.</p>
        </Secao>
        <TituloNumerico id="titulo-numerico" valor={2}>
          entregas para fazer agora
        </TituloNumerico>
      </Item>
      <Item id="aviso" nome="Aviso" arquivo="Aviso.tsx" nivel="Molécula">
        <Aviso>Evidência enviada. A entrega agora está Aguardando aprovação e Carlos foi avisado.</Aviso>
      </Item>
      <Item id="confirmacao" nome="Confirmacao" arquivo="Confirmacao.tsx" nivel="Molécula">
        <div className="w-full max-w-xs">
          <Confirmacao titulo={'Aprovar "Base de dados de ciclos de carga"?'} rotuloConfirmar="Confirmar aprovação" aoConfirmar={() => {}} aoVoltar={() => {}} focarAoAbrir={false}>
            <TextoSecundario as="p" tamanho="pequeno" tom="principal">
              Evidência: Ciclos lote 1.pdf.
            </TextoSecundario>
            <TextoSecundario as="p" tamanho="pequeno" tom="principal">
              A aprovação entra no relatório do período e não pode ser desfeita.
            </TextoSecundario>
          </Confirmacao>
        </div>
      </Item>
      <Item id="pre-visualizacao" nome="PreVisualizacao" arquivo="PreVisualizacao.tsx" nivel="Molécula">
        <div className="flex h-40 w-full flex-col">
          <PreVisualizacao url={IMAGEM_EXEMPLO} tipo="image/svg+xml" nome="Foto da bancada.svg" descricao="Bancada de testes com a célula A" />
        </div>
      </Item>
      <Item id="listas" nome="Lista, ItemEvidencia, ItemComentario e ItemAtividade" arquivo="Lista.tsx" nivel="Molécula">
        <div className="w-full">
          <Lista variante="cartao">
            <ItemEvidencia evidencia={evidencia} autor="Rafael" onAbrir={() => {}} />
            <ItemComentario autor="Carlos Medeiros" data="2026-11-30" texto="Faltou o diagrama de aterramento." />
          </Lista>
        </div>
        <div className="w-full">
          <Lista>
            <ItemAtividade texto='Carlos devolveu "Montagem da bancada de ensaio"' data="2026-11-30" para="/kit" />
            <ItemAtividade texto="Projeto criado" data="2026-11-01" />
          </Lista>
        </div>
        <div className="w-full">
          <Lista variante="densa">
            <ItemLista disposicao="par">
              <span>Marco 3: Modelo de estimativa</span>
              <TextoSecundario as="span" tamanho="pequeno" numeros>
                prazo 30/04/2027
              </TextoSecundario>
            </ItemLista>
          </Lista>
        </div>
      </Item>
      <Item id="pessoas" nome="IdentidadePessoa e GrupoAvatares" arquivo="IdentidadePessoa.tsx" nivel="Molécula">
        <IdentidadePessoa nome="Marina Duarte" organizacao="instituto" detalhe="Gestora do PMO · marina@instituto.exemplo" voce />
        <IdentidadePessoa nome="Carlos Medeiros" organizacao="empresa" detalhe="Engenheiro de baterias" />
        <GrupoAvatares rotulo="Participantes do projeto" pessoas={projeto.participantes.map((p) => ({ ...p, rotuloPapel: ROTULO_PAPEL[p.papel] }))} />
      </Item>
      <Item id="passos" nome="Passos" arquivo="Passos.tsx" nivel="Molécula">
        <div className="w-full">
          <Passos
            orientacao="horizontal"
            rotulo="Passos do assistente"
            passos={[
              { rotulo: 'Modelo', estado: 'feito' },
              { rotulo: 'Dados e marcos', estado: 'atual' },
              { rotulo: 'Empresa parceira', estado: 'futuro' },
            ]}
          />
        </div>
        <Passos rotulo="Passos da entrega" passos={passosDaEntrega('Devolvida')} />
      </Item>
      <Item id="cartoes" nome="Cartao, CartaoOpcao e CartaoEntrega" arquivo="Cartao.tsx" nivel="Molécula">
        <Cartao preenchimento="medio">Superfície com borda fina.</Cartao>
        <CartaoOpcao name="kit-modelo" value="EMBRAPII" titulo="EMBRAPII" descricao="Plano de trabalho em marcos e prestação de contas semestral." defaultChecked />
        <div className="w-60">
          <CartaoEntrega entrega={{ ...entregasDoProjeto[3]!, estado: 'Em execução' }} responsavel="Rafael" />
        </div>
      </Item>
      <Item id="definicoes" nome="ListaDefinicao, ResumoNumeros e GrupoCampos" arquivo="ListaDefinicao.tsx" nivel="Molécula">
        <ListaDefinicao
          itens={[
            { termo: 'Projeto', valor: 'Sensor de vibração' },
            { termo: 'Período', valor: '01/12/2026 a 01/12/2027', numerico: true },
          ]}
        />
        <div className="w-full">
          <ResumoNumeros
            itens={[
              { rotulo: 'Entregas aprovadas', valor: '1 de 4' },
              { rotulo: 'Evidências registradas', valor: '4' },
              { rotulo: 'Marcos concluídos', valor: '0 de 2' },
              { rotulo: 'Entregas atrasadas', valor: '1' },
              { rotulo: 'Aprovadas após o prazo', valor: '0' },
            ]}
          />
        </div>
        <GrupoCampos legenda="Marcos" legendaVisivel>
          <Campo rotulo="Título do marco 1" defaultValue="Planejamento e requisitos" />
        </GrupoCampos>
        <Recolhivel resumo="Aguardando aprovação ou para depois (10)">
          <VazioSecao>Conteúdo recolhido.</VazioSecao>
        </Recolhivel>
        <BlocoAssinatura>Aprovada por Carlos</BlocoAssinatura>
      </Item>
      <Item id="estados" nome="Carregando, Vazio, VazioSecao e Erro" arquivo="EstadoTela.tsx" nivel="Molécula">
        <div className="w-full">
          <Carregando formato="tabela" />
        </div>
        <Vazio titulo="Nenhum projeto ainda" orientacao="Crie o primeiro projeto a partir do modelo de um financiador." />
        <VazioSecao>Nenhum comentário ainda.</VazioSecao>
        <Erro mensagem="Não foi possível carregar os projetos. Verifique a conexão e tente de novo." onTentarDeNovo={() => {}} />
      </Item>
      <Item id="interacao" nome="Abas e PainelLateral" arquivo="Abas.tsx" nivel="Molécula">
        <AbasDeExemplo />
        <PainelDeExemplo />
      </Item>

      <TituloSecao tamanho="subsecao">Organismos</TituloSecao>
      <Item id="tabelas" nome="Tabela, LinhaGrupo e TabelaEntregas" arquivo="TabelaEntregas.tsx" nivel="Organismo">
        <div className="w-full">
          <TabelaEntregas legenda="Entregas de exemplo" itens={itensEntrega} colunas={['responsavel', 'prazo', 'evidencias', 'estado']} usuarioId="rafael" />
        </div>
        <div className="w-full">
          <Tabela legenda="Tabela com grupos de exemplo">
            <Cabeca>
              <Th>Pessoa</Th>
              <Th>Papel</Th>
            </Cabeca>
            <tbody>
              <LinhaGrupo colunas={2}>Instituto de Tecnologia Exemplo (2)</LinhaGrupo>
              <Linha>
                <Td>Marina Duarte</Td>
                <Td>Gestão do PMO</Td>
              </Linha>
              <Linha>
                <Td>Rafael Nogueira</Td>
                <Td>Pesquisador</Td>
              </Linha>
            </tbody>
          </Tabela>
        </div>
        <div className="w-full">
          <ColunaLateral rotulo="Coluna lateral de exemplo">
            <Secao id="acoes-exemplo" titulo="Ações">
              <Botao variante="primario">Registrar evidência</Botao>
            </Secao>
          </ColunaLateral>
        </div>
        <div className="w-full">
          <Tabela variante="documento" legenda="Tabela documento de exemplo" larguras={['60%', '40%']}>
            <Cabeca>
              <Th>Entrega</Th>
              <Th>Prazo</Th>
            </Cabeca>
            <tbody>
              <Linha>
                <Td forte>Levantamento de requisitos</Td>
                <Td numerico>20/11/2026</Td>
              </Linha>
            </tbody>
          </Tabela>
        </div>
      </Item>
      <Item id="aprovacoes" nome="ListaAprovacoes" arquivo="ListaAprovacoes.tsx" nivel="Organismo">
        <div className="w-full">
          <ListaAprovacoes
            id="aprovacoes-exemplo"
            itens={[{ id: 'bat-e2', projetoId: 'baterias', titulo: 'Plano de ensaios de bancada', contexto: 'Marco 1 · Júlia enviou 28/11/2026 · prazo 08/12/2026 (vence em 7 dias)' }]}
          />
        </div>
        <ListaAprovacoes id="aprovacoes-vazia" itens={[]} />
      </Item>
      <Item id="rota" nome="RotaDeMarcos" arquivo="RotaDeMarcos.tsx" nivel="Organismo">
        <div className="w-full">
          <RotaDeMarcos marcos={marcos} inicio={projeto.inicio} hoje={HOJE_DEMO} prestacao={projeto.proximaPrestacaoContas} selecionadoId={marcos[1]?.id} onSelecionar={() => {}} />
        </div>
        <div className="w-full">
          <RotaDeMarcos marcos={marcos} inicio={projeto.inicio} hoje={HOJE_DEMO} prestacao={projeto.proximaPrestacaoContas} compacta />
        </div>
      </Item>
      <Item id="cabecalhos" nome="CabecalhoPagina, CabecalhoProjeto e FaixaPrestacao" arquivo="CabecalhoProjeto.tsx" nivel="Organismo">
        <div className="w-full">
          <CabecalhoPagina titulo="Projetos" descricao="Todos os projetos do instituto." acoes={<span className={classesBotao('primario')}>Novo projeto</span>} />
        </div>
        <div className="w-full">
          <CabecalhoProjeto projeto={projeto} />
        </div>
        <div className="w-full">
          <FaixaPrestacao
            financiador="EMBRAPII"
            data="2027-01-31"
            projetoNome={projeto.nome}
            entregasAprovadas={1}
            totalEntregas={4}
            caminhoRelatorio="/kit"
          />
        </div>
      </Item>
      <Item id="documento" nome="FolhaDocumento e CabecalhoDocumento" arquivo="FolhaDocumento.tsx" nivel="Organismo">
        <div className="w-full">
          <FolhaDocumento rotulo="Documento de exemplo">
            <CabecalhoDocumento
              origem="Instituto de Tecnologia Exemplo · Relatório do período para EMBRAPII"
              titulo={projeto.nome}
              codigo="BAT-2026"
              geradoEm="01/12/2026"
              dados="Empresa parceira: Montadora Horizonte S.A. · TRL 3, meta 6"
            />
          </FolhaDocumento>
        </div>
      </Item>
      <TextoSecundario as="p" tamanho="pequeno">
        Também fazem parte do kit, sem amostra aqui porque dependem da sessão: LayoutApp (menu e barra superior), PainelMarca (tela de entrada) e NaoEncontrada.
      </TextoSecundario>
    </main>
  )
}

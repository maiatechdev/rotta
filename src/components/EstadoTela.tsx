import { ApiError } from '@/lib/api'
import type { UseQueryResult } from '@tanstack/react-query'
import { CircleAlert, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { Botao } from './Botao'
import { Cartao } from './Cartao'
import { NaoEncontrada } from './NaoEncontrada'

interface CarregandoProps {
  rotulo?: string
  /** Forma do esqueleto: `tabela` imita uma lista de linhas; `pagina` imita título e dois blocos. */
  formato?: 'pagina' | 'tabela'
  /** O rótulo vira o h1 da página (só para leitor de tela) enquanto o título real não chega. */
  comoTitulo?: boolean
}

export function Carregando({ rotulo = 'Carregando', formato = 'pagina', comoTitulo }: CarregandoProps) {
  const Rotulo = comoTitulo ? 'h1' : 'span'
  const bloco = 'animate-pulse rounded-md bg-line motion-reduce:animate-none'
  return (
    <div role="status" aria-live="polite" className="space-y-3" aria-label={rotulo}>
      {formato === 'tabela' ? (
        <>
          <div className={`h-9 w-64 ${bloco}`} />
          <Cartao className="divide-y divide-line">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 p-4">
                <div className={`h-4 w-1/3 ${bloco}`} />
                <div className={`h-4 w-1/6 ${bloco}`} />
                <div className={`ml-auto h-4 w-1/6 ${bloco}`} />
              </div>
            ))}
          </Cartao>
        </>
      ) : (
        <>
          <div className={`h-6 w-1/3 ${bloco}`} />
          <div className={`h-24 ${bloco}`} />
          <div className={`h-24 ${bloco}`} />
        </>
      )}
      <Rotulo className="sr-only">{rotulo}</Rotulo>
    </div>
  )
}

interface VazioProps {
  /** A tela não tem outro título de página: este vira o `h1`. */
  comoTitulo?: boolean
  titulo: string
  /** Diz o que fazer a seguir. */
  orientacao: string
  acao?: ReactNode
}

/** Estado vazio da tela, sem caixa: alinhado à esquerda, abaixo do cabeçalho (guardrail de 06/12/2026). */
export function Vazio({ titulo, orientacao, acao, comoTitulo }: VazioProps) {
  const Titulo = comoTitulo ? 'h1' : 'h2'
  return (
    <div className="flex flex-col items-start gap-2 py-2">
      <Inbox aria-hidden size={24} strokeWidth={1.5} className="text-muted" />
      <Titulo className={comoTitulo ? 'text-titulo leading-9' : 'text-subtitulo font-medium'}>{titulo}</Titulo>
      <p className="m-0 max-w-prose text-muted">{orientacao}</p>
      {acao}
    </div>
  )
}

interface ErroProps {
  comoTitulo?: boolean
  /** O que falhou, sem título genérico: "Não foi possível carregar os projetos". */
  titulo?: string
  /** O que fazer agora. */
  mensagem?: string
  onTentarDeNovo?: () => void
}

/** Estado de erro sem caixa, com título que diz o que falhou (guardrail de 06/12/2026). */
export function Erro({ titulo = 'Não foi possível carregar os dados', mensagem = 'Verifique a conexão e tente de novo.', onTentarDeNovo, comoTitulo }: ErroProps) {
  const Titulo = comoTitulo ? 'h1' : 'h2'
  return (
    <div role="alert" className="flex flex-col items-start gap-2 py-2">
      <CircleAlert aria-hidden size={24} strokeWidth={1.5} className="text-atrasado" />
      <Titulo className={comoTitulo ? 'text-titulo leading-9' : 'text-subtitulo font-medium'}>{titulo}</Titulo>
      <p className="m-0 max-w-prose text-muted">{mensagem}</p>
      {onTentarDeNovo && <Botao onClick={onTentarDeNovo}>Tentar de novo</Botao>}
    </div>
  )
}

interface PorConsultaProps<T> {
  consulta: UseQueryResult<T>
  /** Quando devolve verdadeiro, mostra o estado vazio em vez do conteúdo. */
  vazio?: (dados: T) => boolean
  estadoVazio: VazioProps
  /** Passe em telas sem cabeçalho próprio, para o estado de erro ou vazio ser o `h1`. */
  tituloDePagina?: boolean
  /** O que a tela carrega, para o erro dizer o que foi afetado: "os projetos", "o relatório". */
  recurso?: string
  formatoCarregando?: 'pagina' | 'tabela'
  /** Mostrado acima do erro e do vazio quando o cabeçalho da tela depende dos dados (a trilha, por exemplo). */
  contexto?: ReactNode
  children: (dados: T) => ReactNode
}

/** Resolve os três estados de qualquer tela com dados: carregando, erro e vazio. */
export function PorConsulta<T>({ consulta, vazio, estadoVazio, tituloDePagina, recurso, formatoCarregando, contexto, children }: PorConsultaProps<T>) {
  if (consulta.isPending) return <Carregando formato={formatoCarregando} comoTitulo={tituloDePagina} rotulo={recurso ? `Carregando ${recurso}` : 'Carregando'} />
  if (consulta.isError) {
    // 403 e 404: a pessoa não pode ver isto (ou não existe). A mensagem da API diz o quê.
    if (consulta.error instanceof ApiError && (consulta.error.status === 403 || consulta.error.status === 404)) {
      return (
        <NaoEncontrada
          titulo={consulta.error.message.replace(/\.$/, '')}
          orientacao="Confira o link ou volte para a lista de projetos. Se precisa deste acesso, fale com a gestão do projeto."
        />
      )
    }
    const deNegocio = consulta.error instanceof ApiError && consulta.error.status < 500
    return (
      <>
        {contexto}
        <Erro
          titulo={recurso ? `Não foi possível carregar ${recurso}` : undefined}
          mensagem={deNegocio ? consulta.error.message : undefined}
          onTentarDeNovo={() => void consulta.refetch()}
          comoTitulo={tituloDePagina}
        />
      </>
    )
  }
  if (vazio?.(consulta.data))
    return (
      <>
        {contexto}
        <Vazio comoTitulo={tituloDePagina} {...estadoVazio} />
      </>
    )
  return <>{children(consulta.data)}</>
}

/** Seção sem itens: uma frase que diz por que está vazia e o que fazer. Para a tela inteira, ver `Vazio`. */
export function VazioSecao({ children }: { children: ReactNode }) {
  return <p className="text-muted">{children}</p>
}

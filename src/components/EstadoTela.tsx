import { ApiError } from '@/lib/api'
import type { UseQueryResult } from '@tanstack/react-query'
import { CircleAlert, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { Botao } from './Botao'
import { Cartao } from './Cartao'

interface CarregandoProps {
  rotulo?: string
  /** Forma do esqueleto: `tabela` imita uma lista de linhas; `pagina` imita título e dois blocos. */
  formato?: 'pagina' | 'tabela'
}

export function Carregando({ rotulo = 'Carregando', formato = 'pagina' }: CarregandoProps) {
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
      <span className="sr-only">{rotulo}</span>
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

export function Vazio({ titulo, orientacao, acao, comoTitulo }: VazioProps) {
  const Titulo = comoTitulo ? 'h1' : 'h2'
  return (
    <Cartao className="flex flex-col items-start gap-2 p-6">
      <Inbox aria-hidden size={24} strokeWidth={1.5} className="text-muted" />
      <Titulo className="text-xl font-medium">{titulo}</Titulo>
      <p className="max-w-prose text-muted">{orientacao}</p>
      {acao}
    </Cartao>
  )
}

interface ErroProps {
  comoTitulo?: boolean
  mensagem?: string
  onTentarDeNovo?: () => void
}

export function Erro({ mensagem = 'Não foi possível carregar os dados. Tente de novo em instantes.', onTentarDeNovo, comoTitulo }: ErroProps) {
  const Titulo = comoTitulo ? 'h1' : 'h2'
  return (
    <Cartao role="alert" className="flex flex-col items-start gap-2 p-6">
      <CircleAlert aria-hidden size={24} strokeWidth={1.5} className="text-atrasado" />
      <Titulo className="text-xl font-medium">Algo deu errado</Titulo>
      <p className="max-w-prose text-muted">{mensagem}</p>
      {onTentarDeNovo && <Botao onClick={onTentarDeNovo}>Tentar de novo</Botao>}
    </Cartao>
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
  children: (dados: T) => ReactNode
}

/** Resolve os três estados de qualquer tela com dados: carregando, erro e vazio. */
export function PorConsulta<T>({ consulta, vazio, estadoVazio, tituloDePagina, recurso, formatoCarregando, children }: PorConsultaProps<T>) {
  if (consulta.isPending) return <Carregando formato={formatoCarregando} rotulo={recurso ? `Carregando ${recurso}` : 'Carregando'} />
  if (consulta.isError) {
    const deNegocio = consulta.error instanceof ApiError && consulta.error.status < 500
    const mensagem = deNegocio
      ? consulta.error.message
      : recurso
        ? `Não foi possível carregar ${recurso}. Verifique a conexão e tente de novo.`
        : undefined
    return <Erro mensagem={mensagem} onTentarDeNovo={() => void consulta.refetch()} comoTitulo={tituloDePagina} />
  }
  if (vazio?.(consulta.data)) return <Vazio comoTitulo={tituloDePagina} {...estadoVazio} />
  return <>{children(consulta.data)}</>
}

/** Seção sem itens: uma frase que diz por que está vazia e o que fazer. Para a tela inteira, ver `Vazio`. */
export function VazioSecao({ children }: { children: ReactNode }) {
  return <p className="text-muted">{children}</p>
}

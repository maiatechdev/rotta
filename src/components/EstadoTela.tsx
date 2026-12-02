import { ApiError } from '@/lib/api'
import type { UseQueryResult } from '@tanstack/react-query'
import { CircleAlert, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { Botao } from './Botao'
import { Cartao } from './Cartao'

export function Carregando({ rotulo = 'Carregando' }: { rotulo?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3" aria-label={rotulo}>
      <div className="h-6 w-1/3 animate-pulse rounded-md bg-line motion-reduce:animate-none" />
      <div className="h-24 animate-pulse rounded-md bg-line motion-reduce:animate-none" />
      <div className="h-24 animate-pulse rounded-md bg-line motion-reduce:animate-none" />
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
  children: (dados: T) => ReactNode
}

/** Resolve os três estados de qualquer tela com dados: carregando, erro e vazio. */
export function PorConsulta<T>({ consulta, vazio, estadoVazio, tituloDePagina, children }: PorConsultaProps<T>) {
  if (consulta.isPending) return <Carregando />
  if (consulta.isError) {
    const mensagem = consulta.error instanceof ApiError ? consulta.error.message : undefined
    return <Erro mensagem={mensagem} onTentarDeNovo={() => void consulta.refetch()} comoTitulo={tituloDePagina} />
  }
  if (vazio?.(consulta.data)) return <Vazio comoTitulo={tituloDePagina} {...estadoVazio} />
  return <>{children(consulta.data)}</>
}

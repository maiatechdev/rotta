import { cn } from '@/lib/cn'
import type { ComponentProps, ReactNode } from 'react'

type Tamanho = 'secao' | 'subsecao' | 'rotulo' | 'coluna'

interface Props extends Omit<ComponentProps<'h2'>, 'children'> {
  children: ReactNode
  nivel?: 2 | 3
  /**
   * `secao`: título de bloco da página. `subsecao`: grupo dentro de um bloco. `rotulo`: título
   * pequeno em cor secundária. `coluna`: cabeça de coluna do quadro, com a contagem à direita.
   */
  tamanho?: Tamanho
  /** Espaço até o conteúdo de baixo. */
  espaco?: 'nenhum' | 'curto' | 'medio' | 'longo'
  /** Quantidade de itens da seção, ao lado do título. */
  contagem?: number
  /** Botões da seção, alinhados à direita do título. */
  acoes?: ReactNode
  /** Selo ou dado curto logo depois do título, na mesma linha. */
  complemento?: ReactNode
}

const TAMANHOS: Record<Tamanho, string> = {
  secao: 'text-subtitulo font-medium',
  subsecao: 'text-corpo font-semibold',
  rotulo: 'text-pequeno font-semibold text-muted',
  coluna: 'flex items-center justify-between text-pequeno font-semibold',
}
const ESPACOS = { nenhum: '', curto: 'mb-1', medio: 'mb-2', longo: 'mb-3' }

/** Título de seção. A hierarquia do produto: página (`CabecalhoPagina`), seção, subseção. */
export function TituloSecao({ children, nivel = 2, tamanho = 'secao', espaco = 'nenhum', contagem, acoes, complemento, className, ...resto }: Props) {
  const Titulo = nivel === 2 ? 'h2' : 'h3'
  const numero =
    contagem === undefined ? null : tamanho === 'coluna' ? (
      <span className="numeros font-semibold text-muted">{contagem}</span>
    ) : (
      <>
        {' '}
        <span className={cn('numeros text-muted', tamanho !== 'subsecao' && 'font-semibold')}>({contagem})</span>
      </>
    )
  const titulo = (
    <Titulo className={cn(TAMANHOS[tamanho], complemento && 'flex flex-wrap items-center gap-x-3 gap-y-1', !acoes && ESPACOS[espaco], className)} {...resto}>
      {children}
      {numero}
      {complemento}
    </Titulo>
  )
  if (!acoes) return titulo
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', ESPACOS[espaco])}>
      {titulo}
      <div className="flex items-center gap-2">{acoes}</div>
    </div>
  )
}

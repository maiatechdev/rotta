import { cn } from '@/lib/cn'
import { iniciais } from '@/lib/pessoas'

interface Props {
  nome: string
  /** Instituto em azul de apoio (visível nos dois temas); empresa parceira em contorno. A diferença também está no texto ao lado ou no tooltip. */
  organizacao: 'instituto' | 'empresa'
  tamanho?: 'pequeno' | 'medio'
  /**
   * Sem o nome escrito ao lado, o avatar precisa dizer quem é: vira imagem com nome acessível.
   * Com o nome ao lado, é decorativo.
   */
  rotulado?: boolean
}

/** Pessoa representada por iniciais num quadrado. Nunca a única forma de identificar alguém. */
export function Avatar({ nome, organizacao, tamanho = 'medio', rotulado = false }: Props) {
  return (
    <span
      role={rotulado ? 'img' : undefined}
      aria-label={rotulado ? nome : undefined}
      aria-hidden={rotulado ? undefined : true}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md font-semibold',
        tamanho === 'medio' ? 'size-9 text-pequeno' : 'size-7 text-rotulo',
        organizacao === 'instituto' ? 'bg-apoio-forte text-on-apoio' : 'border border-line-strong bg-raised text-ink',
      )}
    >
      {iniciais(nome)}
    </span>
  )
}

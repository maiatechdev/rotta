import { cn } from '@/lib/cn'
import { createContext, useContext, type ReactNode } from 'react'
import { Cartao } from './Cartao'

type Variante = 'cartao' | 'aberta' | 'densa' | 'simples'
type Disposicao = 'bloco' | 'linha' | 'icone' | 'acao' | 'par'

const VarianteDaLista = createContext<Variante>('aberta')

interface Props {
  children: ReactNode
  /**
   * `cartao`: itens clicáveis ou objetos (evidências, comentários) dentro de um cartão.
   * `aberta`: lista solta, separada por linhas finas (atividade). `densa`: linhas curtas de documento.
   * `simples`: sem linhas, dentro de uma célula.
   */
  variante?: Variante
  rotulo?: string
}

export function Lista({ children, variante = 'aberta', rotulo }: Props) {
  const lista = (
    <ul aria-label={rotulo} className={cn('m-0 list-none p-0', variante === 'densa' && 'text-pequeno')}>
      {children}
    </ul>
  )
  return <VarianteDaLista.Provider value={variante}>{variante === 'cartao' ? <Cartao>{lista}</Cartao> : lista}</VarianteDaLista.Provider>
}

const DISPOSICOES: Record<Disposicao, string> = {
  bloco: '',
  linha: 'flex items-baseline justify-between gap-4',
  icone: 'flex gap-3',
  acao: 'flex flex-wrap items-center justify-between gap-4',
  par: 'flex flex-wrap justify-between gap-x-4',
}

interface PropsItem {
  children: ReactNode
  /**
   * `linha`: texto à esquerda e data à direita. `icone`: ícone ou avatar antes do texto.
   * `acao`: texto e um botão. `par`: dois textos que quebram de linha juntos.
   */
  disposicao?: Disposicao
}

export function ItemLista({ children, disposicao = 'bloco' }: PropsItem) {
  const variante = useContext(VarianteDaLista)
  return (
    <li
      className={cn(
        variante !== 'simples' && 'border-b border-line',
        variante === 'cartao' && 'px-4 py-3 last:border-b-0',
        variante === 'aberta' && 'py-3 last:border-b-0',
        variante === 'densa' && 'py-1.5',
        DISPOSICOES[disposicao],
      )}
    >
      {children}
    </li>
  )
}

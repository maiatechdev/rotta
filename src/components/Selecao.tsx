import { cn } from '@/lib/cn'
import { ChevronDown } from 'lucide-react'
import { useId, type SelectHTMLAttributes } from 'react'

interface Props extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  rotulo: string
  opcoes: readonly string[]
  /** Texto da opção que remove o filtro, por exemplo "Todos". Sem ele, não há opção vazia. */
  todos?: string
  valor: string
  aoMudar: (valor: string) => void
}

/** Filtro em lista suspensa nativa: acessível por teclado e leitor de tela sem código extra. */
export function Selecao({ rotulo, opcoes, todos, valor, aoMudar, className, ...resto }: Props) {
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-rotulo font-semibold text-muted">
        {rotulo}
      </label>
      <div className="relative">
        <select
          id={id}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          className="h-10 w-full min-w-44 appearance-none rounded-md border border-line-strong bg-raised pl-3 pr-9 text-ink"
          {...resto}
        >
          {todos !== undefined && <option value="">{todos}</option>}
          {opcoes.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden size={16} strokeWidth={1.75} className="pointer-events-none absolute right-3 top-3 text-muted" />
      </div>
    </div>
  )
}

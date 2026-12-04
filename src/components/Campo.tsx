import { cn } from '@/lib/cn'
import { useId, type InputHTMLAttributes, type Ref } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string
  erro?: string
  ref?: Ref<HTMLInputElement>
}

/** Campo de texto com rótulo visível e mensagem de erro ligada ao input. */
export function Campo({ rotulo, erro, className, ref, ...resto }: Props) {
  const id = useId()
  const idErro = `${id}-erro`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-pequeno font-semibold">
        {rotulo}
      </label>
      <input
        id={id}
        ref={ref}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        className={cn(
          'rounded-md border bg-raised px-3 py-2 text-corpo text-ink placeholder:text-muted',
          erro ? 'border-atrasado' : 'border-line-strong',
          className,
        )}
        {...resto}
      />
      {erro && (
        <p id={idErro} className="text-pequeno text-atrasado">
          {erro}
        </p>
      )}
    </div>
  )
}

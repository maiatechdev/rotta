import { cn } from '@/lib/cn'
import { useId, type Ref, type TextareaHTMLAttributes } from 'react'

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  rotulo: string
  erro?: string
  ajuda?: string
  ref?: Ref<HTMLTextAreaElement>
}

/** Área de texto com rótulo visível, ajuda e erro ligados ao campo. */
export function CampoTexto({ rotulo, erro, ajuda, className, ref, ...resto }: Props) {
  const id = useId()
  const descricao = [ajuda ? `${id}-ajuda` : null, erro ? `${id}-erro` : null].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-pequeno font-semibold">
        {rotulo}
      </label>
      <textarea
        id={id}
        ref={ref}
        rows={3}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao || undefined}
        className={cn(
          'resize-y rounded-md border bg-raised px-3 py-2 text-corpo text-ink placeholder:text-muted',
          erro ? 'border-atrasado' : 'border-line-strong',
          className,
        )}
        {...resto}
      />
      {ajuda && (
        <p id={`${id}-ajuda`} className="text-rotulo text-muted">
          {ajuda}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className="text-pequeno text-atrasado">
          {erro}
        </p>
      )}
    </div>
  )
}

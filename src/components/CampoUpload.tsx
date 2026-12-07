import { cn } from '@/lib/cn'
import { formatarTamanho } from '@/lib/formato'
import { FileText, Upload, X } from 'lucide-react'
import { useId, useState, type DragEvent } from 'react'

interface Props {
  rotulo: string
  arquivo: File | null
  onChange: (arquivo: File | null) => void
  erro?: string
}

/** Arraste um arquivo ou clique. O input real continua focável por teclado. */
export function CampoUpload({ rotulo, arquivo, onChange, erro }: Props) {
  const id = useId()
  const [arrastando, setArrastando] = useState(false)

  function aoSoltar(evento: DragEvent<HTMLLabelElement>) {
    evento.preventDefault()
    setArrastando(false)
    const solto = evento.dataTransfer.files[0]
    if (solto) onChange(solto)
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-pequeno font-semibold">{rotulo}</span>
      {arquivo ? (
        <div className="flex items-center gap-3 rounded-md border border-line-strong bg-surface p-3">
          <FileText aria-hidden size={20} strokeWidth={1.5} className="shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{arquivo.name}</div>
            <div className="numeros text-pequeno font-normal text-muted">{formatarTamanho(Math.ceil(arquivo.size / 1024))}</div>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Remover ${arquivo.name}`}
            className="rounded-md p-1 text-muted hover:bg-line hover:text-ink"
          >
            <X aria-hidden size={18} strokeWidth={1.75} />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault()
            setArrastando(true)
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={aoSoltar}
          className={cn(
            'flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-10 text-center',
            'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-apoio',
            arrastando ? 'border-apoio bg-surface' : erro ? 'border-atrasado' : 'border-line-strong',
          )}
        >
          <Upload aria-hidden size={32} strokeWidth={1.5} className="text-apoio" />
          <span className="text-muted">Nenhuma evidência ainda. Arraste um arquivo ou clique para enviar.</span>
          <span className="text-rotulo text-muted">Até 20 MB.</span>
          <input
            id={id}
            type="file"
            className="sr-only"
            onChange={(e) => onChange(e.target.files?.[0] ?? null)}
            aria-describedby={erro ? `${id}-erro` : undefined}
            aria-invalid={erro ? true : undefined}
          />
        </label>
      )}
      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-pequeno text-atrasado">
          {erro}
        </p>
      )}
    </div>
  )
}

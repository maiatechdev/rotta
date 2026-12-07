import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

interface Props {
  aberto: boolean
  onFechar: () => void
  titulo: string
  /** Painel mais largo, para pré-visualizar arquivos. */
  largo?: boolean
  descricao: string
  children: ReactNode
  onOpenAutoFocus?: ComponentProps<typeof Dialog.Content>['onOpenAutoFocus']
  onCloseAutoFocus?: ComponentProps<typeof Dialog.Content>['onCloseAutoFocus']
}

/**
 * Painel na direita da tela. Aparece e some em fade, sem deslizar. Prende o foco, fecha com Esc e devolve o foco a quem abriu.
 */
export function PainelLateral({ aberto, onFechar, titulo, descricao, children, onOpenAutoFocus, onCloseAutoFocus, largo }: Props) {
  return (
    <Dialog.Root open={aberto} onOpenChange={(valor) => !valor && onFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-azul-principal/50 data-[state=closed]:animate-some data-[state=open]:animate-aparece" />
        <Dialog.Content
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={onCloseAutoFocus}
          className={`fixed inset-y-0 right-0 z-50 flex ${largo ? 'w-[760px]' : 'w-[440px]'} max-w-full flex-col gap-4 border-l border-line bg-raised p-6 shadow-xl data-[state=closed]:animate-some data-[state=open]:animate-aparece`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-subtitulo font-bold leading-7">{titulo}</Dialog.Title>
              <Dialog.Description className="mt-1 text-muted">{descricao}</Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Fechar painel"
              className="rounded-md p-1 text-muted hover:bg-surface hover:text-ink"
            >
              <X aria-hidden size={20} strokeWidth={1.75} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

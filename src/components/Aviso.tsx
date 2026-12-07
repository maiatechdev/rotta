import { CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Retorno de uma ação que deu certo: "Evidência enviada", "Convite enviado". Anunciado a leitores
 * de tela por `role="status"`. Só aparece depois de uma ação, então entra em fade.
 */
export function Aviso({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="mb-6 flex animate-aparece items-start gap-2 rounded-md border border-aprovado bg-raised p-4">
      <CircleCheck aria-hidden size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-aprovado" />
      <p className="m-0 font-medium">{children}</p>
    </div>
  )
}

import { PESSOAS } from '@/mocks/dados'
import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { useSessao } from './sessao'

const PERSONAS = ['marina', 'rafael', 'carlos'].map((id) => PESSOAS.find((p) => p.id === id)!)

/** Troca de papel da demonstração. Existe só no protótipo. */
export function SeletorPapel() {
  const { usuario, entrar } = useSessao()
  if (!usuario) return null

  // Fica na página atual. Se o novo papel não pode vê-la, a guarda de rota o leva à página inicial dele.
  const trocar = (id: string) => entrar(id)

  return (
    <div className="flex items-center gap-2 rounded-md border border-dashed border-line-strong px-3 py-1">
      <span id="rotulo-demo" className="text-rotulo font-semibold leading-4 text-muted">
        Modo demonstração
      </span>
      <Select.Root value={usuario.id} onValueChange={trocar}>
        <Select.Trigger
          aria-labelledby="rotulo-demo"
          className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-pequeno font-semibold hover:bg-surface"
        >
          <Select.Value />
          <Select.Icon>
            <ChevronDown aria-hidden size={14} strokeWidth={1.75} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={4}
            align="start"
            className="z-50 min-w-64 rounded-md border border-line bg-raised p-1 shadow-lg"
          >
            <Select.Viewport>
              {PERSONAS.map((pessoa) => (
                <Select.Item
                  key={pessoa.id}
                  value={pessoa.id}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-pequeno outline-none data-highlighted:bg-surface"
                >
                  <span className="w-4">
                    <Select.ItemIndicator>
                      <Check aria-hidden size={14} strokeWidth={2} />
                    </Select.ItemIndicator>
                  </span>
                  <Select.ItemText>
                    {pessoa.nome.split(' ')[0]} · {pessoa.cargo}
                  </Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  )
}

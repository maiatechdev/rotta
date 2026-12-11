import * as Tooltip from '@radix-ui/react-tooltip'
import { Avatar } from './Avatar'

interface Pessoa {
  id: string
  nome: string
  papel: string
  /** Papel por extenso no tooltip: "Pesquisador", "Empresa parceira". */
  rotuloPapel: string
}

interface Props {
  pessoas: Pessoa[]
  /** Nome do grupo para leitores de tela: "Participantes do projeto". */
  rotulo: string
}

/** Participantes em avatares. O nome e o papel aparecem no tooltip e são lidos pelo leitor de tela. */
export function GrupoAvatares({ pessoas, rotulo }: Props) {
  return (
    <Tooltip.Provider delayDuration={200}>
      <ul aria-label={rotulo} className="m-0 flex list-none gap-1 p-0">
        {pessoas.map((p) => (
          <li key={p.id}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                {/* O nome vai como texto (oculto) do botão, não em aria-label: as iniciais visíveis
                    são decorativas, e o nome acessível não pode contradizer o texto visível (WCAG 2.5.3). */}
                <button type="button" className="rounded-md">
                  <Avatar nome={p.nome} organizacao={p.papel === 'RepresentanteEmpresa' ? 'empresa' : 'instituto'} tamanho="pequeno" />
                  <span className="sr-only">
                    {p.nome}, {p.rotuloPapel}
                  </span>
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content sideOffset={6} className="z-50 rounded-md bg-ink px-2 py-1 text-rotulo text-surface shadow-md data-[state=closed]:animate-some data-[state=delayed-open]:animate-aparece data-[state=instant-open]:animate-aparece">
                  {p.nome} · {p.rotuloPapel}
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </li>
        ))}
      </ul>
    </Tooltip.Provider>
  )
}

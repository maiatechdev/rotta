import type { MarcoDetalhe } from '@/domain/tipos'
import { formatarData } from '@/lib/datas'
import { cn } from '@/lib/cn'
import { BarraProgresso } from './BarraProgresso'
import { SeloEstado } from './SeloEstado'

interface Props {
  marcos: MarcoDetalhe[]
  selecionadoId: string
  onSelecionar: (id: string) => void
}

const FORMA_CHEVRON = 'polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)'
const FORMA_PRIMEIRO = 'polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)'

/** Marcos em chevrons de mesma largura. O selecionado muda as entregas exibidas abaixo. */
export function LinhaDoTempoMarcos({ marcos, selecionadoId, onSelecionar }: Props) {
  return (
    <ol aria-label="Marcos do projeto" className="m-0 mb-6 grid list-none auto-cols-[minmax(200px,1fr)] grid-flow-col gap-1 overflow-x-auto p-0">
      {marcos.map((marco, indice) => {
        const aprovadas = marco.entregas.filter((e) => e.estado === 'Aprovada').length
        const selecionado = marco.id === selecionadoId
        return (
          <li key={marco.id}>
            <button
              type="button"
              aria-pressed={selecionado}
              onClick={() => onSelecionar(marco.id)}
              style={{ clipPath: indice === 0 ? FORMA_PRIMEIRO : FORMA_CHEVRON }}
              className={cn(
                'flex h-full w-full flex-col gap-1 py-3 pr-6 text-left -outline-offset-4 focus-visible:outline-2',
                indice === 0 ? 'pl-4' : 'pl-7',
                selecionado ? 'bg-apoio text-on-apoio' : 'bg-raised text-ink hover:bg-[color-mix(in_srgb,var(--azul-apoio)_8%,var(--surface-raised))]',
              )}
            >
              <span className={cn('text-xs', selecionado ? 'text-on-apoio' : 'text-muted')}>
                Marco {marco.ordem} · {formatarData(marco.prazo)}
              </span>
              <span className="font-semibold leading-5">{marco.titulo}</span>
              <span className={cn('text-xs', selecionado ? 'text-on-apoio' : 'text-muted')}>
                {aprovadas} de {marco.entregas.length} aprovadas
              </span>
              {selecionado ? (
                <div aria-hidden className="mt-1 h-1 w-full rounded-sm bg-on-apoio/30">
                  <div
                    className="h-1 rounded-sm bg-on-apoio"
                    style={{ width: `${marco.entregas.length ? (aprovadas / marco.entregas.length) * 100 : 0}%` }}
                  />
                </div>
              ) : (
                <div className="mt-1">
                  <BarraProgresso valor={aprovadas} total={marco.entregas.length} rotulo={`Entregas aprovadas do marco ${marco.ordem}`} />
                </div>
              )}
              <span className="mt-1 self-start">
                {/* O selo mantém a leitura do estado sem depender da cor do chevron. */}
                <span className={selecionado ? 'rounded-sm bg-raised px-0.5' : undefined}>
                  <SeloEstado estado={marco.estado} />
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

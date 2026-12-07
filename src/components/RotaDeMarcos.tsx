import type { DataISO, MarcoDetalhe } from '@/domain/tipos'
import { cn } from '@/lib/cn'
import { diasEntre, formatarData } from '@/lib/datas'
import { Check, Flag } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { BarraProgresso } from './BarraProgresso'
import { formaChevron, TRIANGULO_ABAIXO } from './formas'
import { SeloEstado } from './SeloEstado'

/** Peso mínimo de um trecho (em dias): marcos curtos continuam legíveis, sem perder a noção de tempo. */
const DIAS_MINIMOS = 90
/** Largura do trecho mais curto: abaixo disso palavras e datas quebrariam. A rota rola em vez de espremer. */
const LARGURA_MINIMA = { normal: 190, compacta: 160 }

interface Props {
  marcos: MarcoDetalhe[]
  inicio: DataISO
  hoje: DataISO
  /** Data da prestação de contas, desenhada como bandeira quando cai dentro da rota. */
  prestacao?: DataISO
  selecionadoId?: string
  onSelecionar?: (id: string) => void
  /** Versão baixa, sem progresso por marco, para painéis. */
  compacta?: boolean
}

interface Trecho {
  marco: MarcoDetalhe
  de: DataISO
  dias: number
}

function trechosDe(marcos: MarcoDetalhe[], inicio: DataISO): Trecho[] {
  return marcos.map((marco, i) => {
    const de = i === 0 ? inicio : (marcos[i - 1]?.prazo ?? inicio)
    return { marco, de, dias: Math.max(diasEntre(de, marco.prazo), DIAS_MINIMOS) }
  })
}

/** Posição de uma data na rota, de 0 a 100. A largura de cada trecho é proporcional à duração. */
function posicaoDe(data: DataISO, trechos: Trecho[]): number {
  const total = trechos.reduce((soma, t) => soma + t.dias, 0)
  let antes = 0
  for (const t of trechos) {
    if (data <= t.marco.prazo) {
      const fracao = Math.min(Math.max(diasEntre(t.de, data) / t.dias, 0), 1)
      return ((antes + fracao * t.dias) / total) * 100
    }
    antes += t.dias
  }
  return 100
}

/**
 * A rota do projeto: um chevron por marco, com largura aproximada pelo tempo (há um mínimo legível), o marcador
 * "hoje" (o laranja da tela) e a bandeira da prestação de contas. O estado de cada marco é
 * sempre escrito, nunca só colorido.
 */
export function RotaDeMarcos({ marcos, inicio, hoje, prestacao, selecionadoId, onSelecionar, compacta }: Props) {
  const trechos = trechosDe(marcos, inicio)
  const ultimoPrazo = marcos.at(-1)?.prazo ?? inicio
  const mostrarHoje = hoje >= inicio && hoje <= ultimoPrazo
  const posicaoHoje = mostrarHoje ? posicaoDe(hoje, trechos) : 0
  // A largura total garante o mínimo no trecho mais curto sem distorcer a proporção entre eles.
  const totalDias = trechos.reduce((soma, t) => soma + t.dias, 0)
  const menorTrecho = Math.min(...trechos.map((t) => t.dias))
  const larguraMinima = Math.ceil((totalDias / menorTrecho) * LARGURA_MINIMA[compacta ? 'compacta' : 'normal'])
  const rolagem = useRef<HTMLDivElement>(null)

  // Em telas estreitas, o marco escolhido precisa aparecer sem a pessoa procurar.
  useEffect(() => {
    const caixa = rolagem.current
    const item = caixa?.querySelector<HTMLElement>('[aria-pressed="true"]')?.closest('li')
    if (!caixa || !item) return
    const visivel = caixa.getBoundingClientRect()
    const alvo = item.getBoundingClientRect()
    if (alvo.right > visivel.right) caixa.scrollLeft += alvo.right - visivel.right
    else if (alvo.left < visivel.left) caixa.scrollLeft -= visivel.left - alvo.left
  }, [selecionadoId])
  const mostrarBandeira = prestacao !== undefined && prestacao >= inicio && prestacao <= ultimoPrazo
  const posicaoBandeira = mostrarBandeira && prestacao ? posicaoDe(prestacao, trechos) : 0
  // Perto do fim, o texto vai para a esquerda do traço; o ícone continua sobre ele.
  const bandeiraNoFim = posicaoBandeira > 65

  return (
    <>
    <div ref={rolagem} className="overflow-x-auto max-lg:hidden">
      <div className="relative" style={{ minWidth: `${larguraMinima}px` }}>
        <div aria-hidden={!mostrarHoje} className="relative h-7">
          {mostrarHoje && (
            <div
              className={cn('absolute top-0 flex items-start gap-1.5 whitespace-nowrap', posicaoHoje > 75 && 'flex-row-reverse')}
              style={
                posicaoHoje > 75
                  ? { right: `${100 - posicaoHoje}%`, transform: 'translateX(6px)' }
                  : { left: `${posicaoHoje}%`, transform: posicaoHoje < 2 ? undefined : 'translateX(-6px)' }
              }
            >
              <span aria-hidden style={{ clipPath: TRIANGULO_ABAIXO }} className="mt-0.5 block h-3 w-3 bg-acento" />
              <span className="numeros text-rotulo font-semibold text-ink">
                hoje, {formatarData(hoje).slice(0, 5)}
              </span>
            </div>
          )}
        </div>

        <div className="relative">
        {mostrarBandeira && (
          <span
            aria-hidden
            className={cn('pointer-events-none absolute -bottom-2 h-2 w-0.5 -translate-x-1/2', 'bg-ink')}
            style={{ left: `${posicaoBandeira}%` }}
          />
        )}
        <ol aria-label="Marcos do projeto" className="m-0 flex list-none gap-1 p-0">
          {trechos.map(({ marco, dias }, indice) => {
            const aprovadas = marco.entregas.filter((e) => e.estado === 'Aprovada').length
            const selecionado = marco.id === selecionadoId
            const concluido = marco.estado === 'Concluído'
            const conteudo = (
              <>
                <span className={cn('text-rotulo', selecionado ? 'text-on-apoio' : 'text-muted')}>
                  Marco {marco.ordem} · {formatarData(marco.prazo)}
                </span>
                <span className={cn('font-semibold leading-5', compacta && 'text-pequeno')}>{marco.titulo}</span>
                {compacta ? (
                  <span className="mt-0.5 flex flex-col gap-0.5 text-rotulo">
                    <span className="flex items-center gap-1">
                      {concluido && <Check aria-hidden size={13} strokeWidth={2.5} />}
                      {marco.estado}
                    </span>
                    {marco.entregas.length > 0 && (
                      <span className="numeros font-semibold">
                        {aprovadas} de {marco.entregas.length} aprovadas
                      </span>
                    )}
                  </span>
                ) : (
                  <>
                    <span className={cn('text-rotulo', selecionado ? 'text-on-apoio' : 'text-muted')}>
                      {aprovadas} de {marco.entregas.length} aprovadas
                    </span>
                    <div className="mt-1">
                      <BarraProgresso
                        valor={aprovadas}
                        total={marco.entregas.length}
                        rotulo={`Entregas aprovadas do marco ${marco.ordem}`}
                        tom={selecionado ? 'sobreApoio' : 'padrao'}
                        decorativa={selecionado}
                      />
                    </div>
                    <span className="mt-1 self-start">
                      <span className={selecionado ? 'inline-flex rounded-sm bg-raised' : undefined}>
                        <SeloEstado estado={marco.estado} />
                      </span>
                    </span>
                  </>
                )}
              </>
            )
            const classes = cn(
              'flex h-full w-full flex-col gap-1 py-3 pr-6 text-left',
              indice === 0 ? 'pl-4' : 'pl-7',
              selecionado
                ? 'bg-apoio-forte text-on-apoio'
                : 'bg-raised text-ink',
            )
            const estilo = { clipPath: formaChevron(14, indice === 0) }
            return (
              <li key={marco.id} style={{ flex: `${dias} 1 0` }} className="min-w-0">
                {onSelecionar ? (
                  <button
                    type="button"
                    aria-pressed={selecionado}
                    onClick={() => onSelecionar(marco.id)}
                    style={estilo}
                    className={cn(classes, '-outline-offset-4 focus-visible:outline-2', !selecionado && 'hover:bg-[color-mix(in_srgb,var(--azul-apoio)_8%,var(--surface-raised))]')}
                  >
                    {conteudo}
                  </button>
                ) : (
                  <div style={estilo} className={classes}>
                    {conteudo}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        </div>

        <div className="relative mt-0 h-8">
          {mostrarBandeira && prestacao && (
            <div
              className={cn(
                'absolute top-2 flex items-center gap-1 whitespace-nowrap text-rotulo',
                bandeiraNoFim && 'flex-row-reverse',
                'text-ink',
              )}
              style={
                bandeiraNoFim
                  ? { right: `${100 - posicaoBandeira}%`, transform: 'translateX(2px)' }
                  : { left: `${posicaoBandeira}%`, transform: 'translateX(-2px)' }
              }
            >
              <Flag aria-hidden size={13} strokeWidth={1.75} />
              <span>
                Prestação de contas, <span className="numeros font-semibold">{formatarData(prestacao)}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
    <RotaVertical marcos={marcos} hoje={mostrarHoje ? hoje : undefined} prestacao={mostrarBandeira ? prestacao : undefined} selecionadoId={selecionadoId} onSelecionar={onSelecionar} />
    </>
  )
}

interface PropsVertical {
  marcos: MarcoDetalhe[]
  hoje?: DataISO
  prestacao?: DataISO
  selecionadoId?: string
  onSelecionar?: (id: string) => void
}

/** Marcador entre dois marcos na rota vertical: "hoje" (laranja) ou a prestação de contas (bandeira). */
function Marcador({ tipo, data }: { tipo: 'hoje' | 'prestacao'; data: DataISO }) {
  return (
    <li className="flex items-center gap-1.5 py-1 text-rotulo leading-4 text-ink">
      {tipo === 'hoje' ? (
        <>
          <span style={{ clipPath: TRIANGULO_ABAIXO }} className="block h-3 w-3 bg-acento" />
          <span className="numeros font-semibold">hoje, {formatarData(data).slice(0, 5)}</span>
        </>
      ) : (
        <>
          <Flag aria-hidden size={13} strokeWidth={1.75} />
          <span>
            Prestação de contas, <span className="numeros font-semibold">{formatarData(data)}</span>
          </span>
        </>
      )}
    </li>
  )
}

/**
 * A mesma rota abaixo de 1024 px: marcos um embaixo do outro, nada escondido em rolagem lateral
 * (guardrail de 06/12/2026). "Hoje" e a prestação de contas entram entre os marcos, na ordem do tempo.
 */
function RotaVertical({ marcos, hoje, prestacao, selecionadoId, onSelecionar }: PropsVertical) {
  const antesDe = (data: DataISO | undefined, i: number) =>
    data !== undefined && data <= (marcos[i]?.prazo ?? '') && (i === 0 || data > (marcos[i - 1]?.prazo ?? ''))
  return (
    <ol aria-label="Marcos do projeto" className="m-0 flex list-none flex-col p-0 lg:hidden">
      {marcos.map((marco, i) => {
        const aprovadas = marco.entregas.filter((e) => e.estado === 'Aprovada').length
        const selecionado = marco.id === selecionadoId
        const conteudo = (
          <>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className={cn('text-rotulo leading-4', selecionado ? 'text-on-apoio' : 'text-muted')}>
                Marco {marco.ordem} · <span className="numeros">{formatarData(marco.prazo)}</span>
              </span>
              <span className="font-semibold leading-5">{marco.titulo}</span>
              <span className={cn('numeros text-rotulo leading-4', selecionado ? 'text-on-apoio' : 'text-muted')}>
                {aprovadas} de {marco.entregas.length} aprovadas
              </span>
            </span>
            <span className={selecionado ? 'inline-flex shrink-0 rounded-sm bg-raised' : 'shrink-0'}>
              <SeloEstado estado={marco.estado} />
            </span>
          </>
        )
        const classes = cn(
          'flex w-full items-start justify-between gap-4 rounded-md px-3 py-2.5 text-left',
          selecionado ? 'bg-apoio-forte text-on-apoio' : 'text-ink',
        )
        return [
          antesDe(hoje, i) && hoje && <Marcador key={`hoje-${marco.id}`} tipo="hoje" data={hoje} />,
          antesDe(prestacao, i) && prestacao && <Marcador key={`prestacao-${marco.id}`} tipo="prestacao" data={prestacao} />,
          <li key={marco.id} className="border-b border-line last:border-b-0">
            {onSelecionar ? (
              <button type="button" aria-pressed={selecionado} onClick={() => onSelecionar(marco.id)} className={cn(classes, !selecionado && 'hover:bg-surface')}>
                {conteudo}
              </button>
            ) : (
              <div className={classes}>{conteudo}</div>
            )}
          </li>,
        ]
      })}
    </ol>
  )
}

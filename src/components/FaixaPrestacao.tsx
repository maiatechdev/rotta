import type { Financiador } from '@/domain/tipos'
import { diasEntre, formatarData, HOJE_DEMO } from '@/lib/datas'
import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { classesBotao } from './Botao'
import { LinkTexto } from './LinkTexto'
import { NumeroDestaque } from './NumeroDestaque'
import { PainelEscuro } from './PainelEscuro'
import { SegmentosChevron } from './SegmentosChevron'

interface Props {
  financiador: Financiador
  data: string
  projetoNome: string
  entregasAprovadas: number
  totalEntregas: number
  atrasadas: number
  /** A entrega atrasada mais antiga, para o link direto. */
  primeiraAtrasada?: { titulo: string; caminho: string }
  caminhoRelatorio: string
  /** A rota de marcos do projeto, quando carregada. */
  rota?: ReactNode
}

/** Destaque da gestora: quanto falta para a prestação de contas e o que ainda não está pronto. */
export function FaixaPrestacao({ financiador, data, projetoNome, entregasAprovadas, totalEntregas, atrasadas, primeiraAtrasada, caminhoRelatorio, rota }: Props) {
  const dias = diasEntre(HOJE_DEMO, data)
  const verbo = dias === 0 ? 'vence' : dias > 0 ? 'vence em' : 'venceu há'
  const n = Math.abs(dias)
  return (
    <PainelEscuro aria-labelledby="prestacao" className="mb-8">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h2 id="prestacao" className="m-0">
            <span className="block text-xl font-medium">
              Prestação de contas {financiador} {verbo}
            </span>
            <span className="mt-1 block">
              {dias === 0 ? <NumeroDestaque valor="hoje" tamanho="grande" /> : <NumeroDestaque valor={n} unidade={n === 1 ? 'dia' : 'dias'} tamanho="capa" />}
            </span>
          </h2>
          <p className="m-0 mt-3 text-on-painel-muted">
            <span className="numeros">{formatarData(data)}</span> · {projetoNome}
          </p>
          {atrasadas > 0 && (
            <p className="m-0 mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
              <TriangleAlert aria-hidden size={16} strokeWidth={1.75} />
              {atrasadas} {atrasadas === 1 ? 'entrega atrasada' : 'entregas atrasadas'} no portfólio
              {primeiraAtrasada && (
                <LinkTexto to={primeiraAtrasada.caminho} tom="herdado" sublinhado>
                  {atrasadas === 1 ? primeiraAtrasada.titulo : 'Abrir a mais antiga'}
                </LinkTexto>
              )}
            </p>
          )}
        </div>
        <div className="flex min-w-[240px] flex-col items-start gap-3">
          <div className="w-full">
            <div className="numeros mb-1.5 text-pequeno">
              {entregasAprovadas} de {totalEntregas} entregas do período aprovadas
            </div>
            <SegmentosChevron valor={entregasAprovadas} total={totalEntregas} rotulo="Entregas aprovadas do projeto" tom="painel" />
          </div>
          <Link to={caminhoRelatorio} className={classesBotao('painel')}>
            Ver relatório do período
          </Link>
        </div>
      </div>
      {rota && <div className="mt-6">{rota}</div>}
    </PainelEscuro>
  )
}

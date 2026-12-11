import type { Financiador } from '@/domain/tipos'
import { diasEntre, formatarData } from '@/lib/datas'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { classesBotao } from './Botao'
import { SegmentosChevron } from './SegmentosChevron'
import { TextoSecundario } from './TextoSecundario'
import { useHoje } from '@/features/sessao/sessao'

interface Props {
  financiador: Financiador
  data: string
  projetoNome: string
  entregasAprovadas: number
  totalEntregas: number
  caminhoRelatorio: string
  /** A rota de marcos do projeto, quando carregada. */
  rota?: ReactNode
}

/**
 * Cabeçalho de seção da gestora: quanto falta para a prestação de contas, quanto do período já foi
 * aprovado e a linha de marcos. Claro, com o número em tamanho de título (curadoria de 03/12/2026).
 * Os atrasos ficam na aba "Atrasadas", logo abaixo, e não se repetem aqui.
 */
export function FaixaPrestacao({ financiador, data, projetoNome, entregasAprovadas, totalEntregas, caminhoRelatorio, rota }: Props) {
  const hoje = useHoje()
  const dias = diasEntre(hoje, data)
  const n = Math.abs(dias)
  const prazo = dias === 0 ? 'hoje' : `${n} ${n === 1 ? 'dia' : 'dias'}`
  const verbo = dias === 0 ? 'vence' : dias > 0 ? 'vence em' : 'venceu há'
  return (
    <section aria-labelledby="prestacao" className="mb-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="min-w-0">
          <h2 id="prestacao" className="m-0 text-subtitulo font-medium">
            Prestação de contas {financiador} {verbo} <span className="numeros text-titulo font-bold">{prazo}</span>
          </h2>
          <TextoSecundario as="p" tamanho="corpo" className="mt-1">
            {formatarData(data)} · {projetoNome}
          </TextoSecundario>
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div className="min-w-48">
            <TextoSecundario tamanho="pequeno" tom="principal" numeros className="mb-1.5">
              {entregasAprovadas} de {totalEntregas} entregas do período aprovadas
            </TextoSecundario>
            <SegmentosChevron valor={entregasAprovadas} total={totalEntregas} rotulo="Entregas aprovadas do período" />
          </div>
          <Link to={caminhoRelatorio} className={classesBotao('secundario')}>
            Ver relatório do período
          </Link>
        </div>
      </div>
      {rota}
    </section>
  )
}

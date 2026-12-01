import { Cartao } from '@/components/Cartao'
import { classesBotao } from '@/components/Botao'
import type { ProjetoDetalhe } from '@/domain/tipos'
import { formatarData, HOJE_DEMO, prazoRelativo } from '@/lib/datas'
import { PESSOAS } from '@/mocks/dados'
import { Link } from 'react-router-dom'

/** Destaque único da tela da empresa: o triângulo da marca, só preenchimento. */
function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 12 16" className="h-4 w-3 shrink-0 fill-acento">
      <path d="M0 0 L12 8 L0 16 Z" />
    </svg>
  )
}

/** T7: o que depende da empresa vem antes de qualquer outra coisa. */
export function AguardandoSuaAprovacao({ projeto }: { projeto: ProjetoDetalhe }) {
  const pendentes = projeto.marcos.flatMap((marco) =>
    marco.entregas.filter((e) => e.estado === 'Aguardando aprovação').map((entrega) => ({ marco, entrega })),
  )

  return (
    <section aria-labelledby="aguardando" className="mb-6">
      <h2 id="aguardando" className="mb-2 flex items-center gap-2 text-xl font-medium">
        <Chevron />
        Aguardando sua aprovação
        <span className="numeros text-muted">{pendentes.length}</span>
      </h2>
      {pendentes.length === 0 ? (
        <Cartao className="p-4 text-muted">
          Nada aguardando a sua aprovação. Quando o instituto enviar uma evidência, a entrega aparece aqui.
        </Cartao>
      ) : (
        <Cartao>
          <ul className="m-0 list-none p-0">
            {pendentes.map(({ marco, entrega }) => {
              const autor = PESSOAS.find((p) => p.id === entrega.responsavelId)
              const ultima = entrega.evidencias.at(-1)
              return (
                <li
                  key={entrega.id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">{entrega.titulo}</div>
                    <div className="text-[13px] text-muted">
                      Marco {marco.ordem} · {autor?.nome.split(' ')[0]} enviou{' '}
                      {ultima ? formatarData(ultima.enviadaEm) : 'a evidência'} · prazo {formatarData(entrega.prazo)} (
                      {prazoRelativo(entrega.prazo, HOJE_DEMO, 'venceu')})
                    </div>
                  </div>
                  <Link to={`/projetos/${projeto.id}/entregas/${entrega.id}`} className={classesBotao('primario')}>
                    Abrir entrega
                  </Link>
                </li>
              )
            })}
          </ul>
        </Cartao>
      )}
    </section>
  )
}

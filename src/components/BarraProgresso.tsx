interface Props {
  valor: number
  total: number
  /** Nome lido por leitores de tela, por exemplo "Marcos concluídos". */
  rotulo: string
}

export function BarraProgresso({ valor, total, rotulo }: Props) {
  const percentual = total === 0 ? 0 : Math.round((valor / total) * 100)
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={valor}
      className="h-1 w-full rounded-sm bg-line"
    >
      <div className="h-1 rounded-sm bg-apoio" style={{ width: `${percentual}%` }} />
    </div>
  )
}

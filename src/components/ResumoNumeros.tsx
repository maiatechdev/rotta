interface Item {
  rotulo: string
  valor: string
}

/** Números de um resumo em linha, com rótulo pequeno e sem caixa em volta de cada um. */
export function ResumoNumeros({ itens }: { itens: Item[] }) {
  return (
    <dl className="m-0 grid grid-cols-5 gap-4 border-y border-line py-4 max-md:grid-cols-2">
      {itens.map((item) => (
        <div key={item.rotulo}>
          <dt className="text-rotulo text-muted">{item.rotulo}</dt>
          <dd className="numeros m-0 text-subtitulo font-semibold">{item.valor}</dd>
        </div>
      ))}
    </dl>
  )
}

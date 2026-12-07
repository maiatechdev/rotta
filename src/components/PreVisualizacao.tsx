interface Props {
  url: string
  tipo: string
  nome: string
  /** Texto alternativo da imagem. */
  descricao?: string
}

/** Pré-visualização de um arquivo de evidência: PDF em quadro com borda fina, imagem sem moldura. Devolve `null` para outros tipos. */
export function PreVisualizacao({ url, tipo, nome, descricao }: Props) {
  if (tipo === 'application/pdf') return <iframe title={`Pré-visualização de ${nome}`} src={url} className="min-h-0 w-full flex-1 rounded-md border border-line" />
  if (tipo.startsWith('image/')) return <img src={url} alt={descricao || nome} className="min-h-0 max-w-full flex-1 object-contain" />
  return null
}

interface Props {
  url: string
  tipo: string
  nome: string
  /** Texto alternativo da imagem. */
  descricao?: string
}

/**
 * Pré-visualização de um arquivo de evidência: PDF em quadro com borda fina, imagem sem moldura.
 * Devolve `null` para outros tipos.
 *
 * O PDF fica fora da ordem do Tab (#37): com o foco dentro dele, o visualizador do navegador fica
 * com as teclas e o Esc não fecha o painel. Pelo teclado, o arquivo inteiro sai por "Baixar arquivo".
 */
export function PreVisualizacao({ url, tipo, nome, descricao }: Props) {
  if (tipo === 'application/pdf')
    return <iframe title={`Pré-visualização de ${nome}`} src={url} tabIndex={-1} className="min-h-0 w-full flex-1 rounded-md border border-line" />
  if (tipo.startsWith('image/')) return <img src={url} alt={descricao || nome} className="min-h-0 max-w-full flex-1 object-contain" />
  return null
}

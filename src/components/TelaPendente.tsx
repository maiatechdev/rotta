import { CabecalhoPagina } from './CabecalhoPagina'
import { Vazio } from './EstadoTela'

/** Marcador das telas que ainda não foram construídas. Sai de cena a cada issue concluída. */
export function TelaPendente({ titulo, issue }: { titulo: string; issue: number }) {
  return (
    <>
      <CabecalhoPagina titulo={titulo} />
      <Vazio
        titulo="Tela em construção"
        orientacao={`Esta tela será entregue na issue #${issue} da milestone M0 Protótipo.`}
      />
    </>
  )
}

import { caminhoEntrega } from '@/lib/rotas'
import { Link } from 'react-router-dom'
import { classesBotao } from './Botao'
import { VazioSecao } from './EstadoTela'
import { ItemLista, Lista } from './Lista'
import { TituloNumerico } from './NumeroDestaque'
import { TextoSecundario } from './TextoSecundario'

export interface ItemAprovacao {
  id: string
  projetoId: string
  titulo: string
  /** Linha de contexto: de qual projeto ou marco, quem enviou, o prazo. */
  contexto: string
}

interface Props {
  /** Id do título, para a seção apontar para ele. */
  id: string
  itens: ItemAprovacao[]
}

/** O que espera a decisão da empresa: a contagem como título e um botão por entrega. */
export function ListaAprovacoes({ id, itens }: Props) {
  return (
    <section aria-labelledby={id}>
      <TituloNumerico id={id} valor={itens.length}>
        {itens.length === 1 ? 'entrega aguardando' : 'entregas aguardando'} sua aprovação
      </TituloNumerico>
      {itens.length === 0 ? (
        <VazioSecao>Nada aguardando a sua aprovação. Quando o instituto enviar uma evidência, a entrega aparece aqui.</VazioSecao>
      ) : (
        <Lista variante="cartao" rotulo="Entregas aguardando sua aprovação">
          {itens.map((item) => (
            <ItemLista key={item.id} disposicao="acao">
              <div className="min-w-0">
                <div className="font-semibold">{item.titulo}</div>
                <TextoSecundario tamanho="pequeno">{item.contexto}</TextoSecundario>
              </div>
              <Link to={caminhoEntrega(item)} className={classesBotao('primario')} aria-label={`Abrir entrega ${item.titulo}`}>
                Abrir entrega
              </Link>
            </ItemLista>
          ))}
        </Lista>
      )}
    </section>
  )
}

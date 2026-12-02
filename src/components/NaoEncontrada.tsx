import { Link } from 'react-router-dom'
import { classesBotao } from './Botao'
import { Vazio } from './EstadoTela'

export function NaoEncontrada() {
  return (
    <Vazio
      comoTitulo
      titulo="Página não encontrada"
      orientacao="O endereço não existe ou o item foi removido. Confira o link ou volte para a lista de projetos."
      acao={
        <Link to="/projetos" className={classesBotao('primario', 'mt-2')}>
          Ver projetos
        </Link>
      }
    />
  )
}

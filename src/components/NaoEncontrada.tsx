import { Link } from 'react-router-dom'
import { classesBotao } from './Botao'
import { Vazio } from './EstadoTela'
import { useTituloAba } from '@/lib/useTituloAba'

interface Props {
  titulo?: string
  orientacao?: string
}

/**
 * Endereço que não existe ou recurso que a pessoa não pode ver. A API responde 404 nos dois
 * casos, de propósito, para não revelar que o projeto existe (CLAUDE.md, seção 7). Sem
 * "Tentar de novo": tentar de novo não muda nada; o caminho é voltar para a lista.
 */
export function NaoEncontrada({
  titulo = 'Página não encontrada',
  orientacao = 'O endereço não existe ou o item foi removido. Confira o link ou volte para a lista de projetos.',
}: Props) {
  useTituloAba(titulo)
  return (
    <Vazio
      comoTitulo
      titulo={titulo}
      orientacao={orientacao}
      acao={
        <Link to="/projetos" className={classesBotao('primario', 'mt-2')}>
          Ver projetos
        </Link>
      }
    />
  )
}

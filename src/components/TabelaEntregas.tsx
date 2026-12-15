import type { DataISO, EstadoEntrega } from '@/domain/tipos'
import { atrasoNoSelo } from '@/domain/estados'
import { caminhoEntrega } from '@/lib/rotas'
import type { ReactNode } from 'react'
import { DataPrazo } from './DataPrazo'
import { LinkTexto } from './LinkTexto'
import { SeloEntrega } from './SeloEntrega'
import { Cabeca, Linha, Tabela, Td, Th } from './Tabela'
import { TextoSecundario } from './TextoSecundario'
import { useHoje } from '@/features/sessao/sessao'
import { useNomes } from '@/lib/pessoas'

export interface ItemEntrega {
  id: string
  projetoId: string
  titulo: string
  estado: EstadoEntrega
  prazo: DataISO
  responsavelId?: string
  projetoNome?: string
  evidencias?: number
  /** Entrega devolvida: o motivo aparece abaixo do nome, para a lista já dizer o que refazer. */
  motivoDevolucao?: string | null
}

/** `prazo`: data e prazo relativo. `data`: só a data. */
type Coluna = 'responsavel' | 'prazo' | 'data' | 'evidencias' | 'estado' | 'acao'

interface Props {
  legenda: string
  itens: ItemEntrega[]
  /** Colunas depois de "Entrega", na ordem. */
  colunas: Coluna[]
  /** Quem está logado: a coluna de responsável marca "(você)". */
  usuarioId?: string
  /** Mostra o projeto abaixo do nome da entrega (listas com vários projetos). */
  mostrarProjeto?: boolean
  /** Ação de cada linha. Use botão de contorno: o primário fica um só por área. */
  acao?: (item: ItemEntrega) => ReactNode
}

const CABECAS: Record<Coluna, string> = { responsavel: 'Responsável', prazo: 'Prazo', data: 'Prazo', evidencias: 'Evidências', estado: 'Estado', acao: 'Ação' }

/** Tabela de entregas usada em todas as telas: uma só forma de mostrar entrega, prazo e estado. */
export function TabelaEntregas({ legenda, itens, colunas, usuarioId, mostrarProjeto = false, acao }: Props) {
  const hoje = useHoje()
  const { primeiroNome } = useNomes()
  return (
    <Tabela legenda={legenda}>
      <Cabeca>
        <Th>Entrega</Th>
        {colunas.map((c) => (
          <Th key={c}>{CABECAS[c]}</Th>
        ))}
      </Cabeca>
      <tbody>
        {itens.map((item) => (
          <Linha key={item.id}>
            <Td>
              <LinkTexto to={caminhoEntrega(item)} forte>
                {item.titulo}
              </LinkTexto>
              {mostrarProjeto && item.projetoNome && <TextoSecundario>{item.projetoNome}</TextoSecundario>}
              {item.estado === 'Devolvida' && item.motivoDevolucao && (
                <TextoSecundario tom="principal" className="mt-1 max-w-prose">
                  Motivo da devolução: {item.motivoDevolucao}
                </TextoSecundario>
              )}
            </Td>
            {colunas.map((c) => {
              switch (c) {
                case 'responsavel':
                  return (
                    <Td key={c}>
                      {item.responsavelId ? primeiroNome(item.responsavelId) : ''}
                      {item.responsavelId === usuarioId && <TextoSecundario as="span" tamanho="corpo"> (você)</TextoSecundario>}
                    </Td>
                  )
                case 'prazo':
                  return (
                    <Td key={c} semQuebra>
                      <DataPrazo
                        data={item.prazo}
                        concluida={item.estado === 'Aprovada'}
                        relativo={!(colunas.includes('estado') && atrasoNoSelo(item, hoje))}
                      />
                    </Td>
                  )
                case 'data':
                  return (
                    <Td key={c} semQuebra>
                      <DataPrazo data={item.prazo} relativo={false} peso="normal" />
                    </Td>
                  )
                case 'evidencias':
                  return (
                    <Td key={c} numerico>
                      {item.evidencias ?? 0}
                    </Td>
                  )
                case 'estado':
                  return (
                    <Td key={c}>
                      <SeloEntrega entrega={item} />
                    </Td>
                  )
                case 'acao':
                  return (
                    <Td key={c} semQuebra>
                      {acao?.(item)}
                    </Td>
                  )
              }
            })}
          </Linha>
        ))}
      </tbody>
    </Tabela>
  )
}

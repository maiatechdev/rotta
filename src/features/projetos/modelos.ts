import type { DataISO, NovoProjeto } from '@/domain/tipos'
import { adicionarMeses } from '@/lib/datas'

export type Modelo = NovoProjeto['modelo']

interface ModeloDeFinanciador {
  titulo: string
  descricao: string
  /** Marcos sugeridos e o mês, a partir do início, em que vencem. */
  marcos: ReadonlyArray<readonly [titulo: string, mes: number]>
  /** Meses entre o início e a primeira prestação de contas. `null` = no fim do projeto. */
  mesesAtePrestacao: number | null
}

export const DURACAO_PADRAO_MESES = 12

export const MODELOS: Record<Modelo, ModeloDeFinanciador> = {
  EMBRAPII: {
    titulo: 'EMBRAPII',
    descricao: 'Plano de trabalho em marcos e prestação de contas semestral.',
    marcos: [
      ['Planejamento e requisitos', 3],
      ['Desenvolvimento do protótipo', 6],
      ['Validação em bancada', 9],
      ['Transferência e relatório final', 12],
    ],
    mesesAtePrestacao: 6,
  },
  Genérico: {
    titulo: 'Genérico',
    descricao: 'Sem regras de financiador. Marcos livres e prestação de contas no fim do projeto.',
    marcos: [
      ['Planejamento', 4],
      ['Execução', 8],
      ['Encerramento', 12],
    ],
    mesesAtePrestacao: null,
  },
}

/** Valores iniciais do passo 2 para o modelo escolhido, a partir da data de início. */
export function padroesDoModelo(modelo: Modelo, inicio: DataISO) {
  const m = MODELOS[modelo]
  const fim = adicionarMeses(inicio, DURACAO_PADRAO_MESES)
  return {
    fim,
    proximaPrestacaoContas: m.mesesAtePrestacao === null ? fim : adicionarMeses(inicio, m.mesesAtePrestacao),
    marcos: m.marcos.map(([titulo, mes]) => ({ titulo, prazo: adicionarMeses(inicio, mes) })),
  }
}

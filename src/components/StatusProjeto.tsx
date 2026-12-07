import type { StatusProjeto as Status } from '@/domain/tipos'
import { SeloEstado } from './SeloEstado'
import { TextoSecundario } from './TextoSecundario'

interface Props {
  status: Status
  atrasadas: number
  aguardando: number
  /** Para a empresa, "aguardando sua aprovação". */
  daEmpresa?: boolean
}

/** Status de um projeto na lista: um selo só; as contagens em texto abaixo (guardrail de 06/12/2026). */
export function StatusProjeto({ status, atrasadas, aguardando, daEmpresa = false }: Props) {
  return (
    <div className="flex flex-col items-start gap-1">
      <SeloEstado estado={status} />
      {atrasadas > 0 && (
        <TextoSecundario tom="atrasado">
          {atrasadas} {atrasadas === 1 ? 'entrega atrasada' : 'entregas atrasadas'}
        </TextoSecundario>
      )}
      {aguardando > 0 && <TextoSecundario>{aguardando} {daEmpresa ? 'aguardando sua aprovação' : 'aguardando aprovação'}</TextoSecundario>}
    </div>
  )
}

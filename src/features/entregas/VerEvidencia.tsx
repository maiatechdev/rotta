import { Botao } from '@/components/Botao'
import { Carregando, Erro } from '@/components/EstadoTela'
import { PainelLateral } from '@/components/PainelLateral'
import type { Evidencia } from '@/domain/tipos'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { baixar, obterArquivo } from './arquivos'

interface Props {
  evidencia: Evidencia | null
  onFechar: () => void
  devolverFoco: () => void
}

function useEnderecoTemporario(arquivo: Blob | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!arquivo) return
    const novo = URL.createObjectURL(arquivo)
    setUrl(novo)
    return () => {
      URL.revokeObjectURL(novo)
      setUrl(null)
    }
  }, [arquivo])
  return url
}

/** Pré-visualização da evidência, para quem aprova ver o arquivo antes de decidir. */
export function VerEvidencia({ evidencia, onFechar, devolverFoco }: Props) {
  const consulta = useQuery({
    queryKey: ['arquivo', evidencia?.id],
    queryFn: () => obterArquivo(evidencia?.id ?? ''),
    enabled: evidencia !== null,
  })
  const url = useEnderecoTemporario(consulta.data)
  const tipo = consulta.data?.type ?? ''

  return (
    <PainelLateral
      largo
      aberto={evidencia !== null}
      onFechar={onFechar}
      titulo={evidencia?.nomeArquivo ?? 'Evidência'}
      descricao={evidencia?.descricao || 'Arquivo anexado a esta entrega.'}
      onCloseAutoFocus={(evento) => {
        evento.preventDefault()
        devolverFoco()
      }}
    >
      {consulta.isPending && <Carregando rotulo="Carregando o arquivo" />}
      {consulta.isError && <Erro mensagem="Não foi possível abrir o arquivo. Tente de novo." onTentarDeNovo={() => void consulta.refetch()} />}
      {url && tipo === 'application/pdf' && (
        <iframe title={`Pré-visualização de ${evidencia?.nomeArquivo}`} src={url} className="min-h-0 w-full flex-1 rounded-md border border-line" />
      )}
      {url && tipo.startsWith('image/') && (
        <img src={url} alt={evidencia?.descricao || evidencia?.nomeArquivo} className="min-h-0 max-w-full flex-1 object-contain" />
      )}
      {url && tipo !== 'application/pdf' && !tipo.startsWith('image/') && (
        <p className="m-0 flex-1 text-muted">Este tipo de arquivo não tem pré-visualização. Baixe para abrir.</p>
      )}
      {consulta.data && evidencia && (
        <div>
          <Botao variante="primario" onClick={() => baixar(consulta.data, evidencia.nomeArquivo)}>
            <Download aria-hidden size={18} strokeWidth={1.75} />
            Baixar arquivo
          </Botao>
        </div>
      )}
    </PainelLateral>
  )
}

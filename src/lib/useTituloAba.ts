import { useEffect } from 'react'

const MARCA = 'Rotta'

/**
 * Título da aba do navegador: "Visão geral · Rotta". Sem título (dados ainda carregando), fica só "Rotta".
 * Cada tela chama uma vez, no componente da rota; as amostras do /kit não chamam (#40).
 */
export function useTituloAba(titulo?: string | null) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · ${MARCA}` : MARCA
    return () => {
      document.title = MARCA
    }
  }, [titulo])
}

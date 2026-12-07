import { useCallback, useEffect, useState } from 'react'

export type Tema = 'claro' | 'escuro'

const CHAVE = 'rotta.tema'

/** O claro é sempre o padrão, qualquer que seja o tema do sistema. O escuro só vale se a pessoa escolher. */
function temaSalvo(): Tema {
  try {
    const salvo = window.localStorage.getItem(CHAVE)
    if (salvo === 'claro' || salvo === 'escuro') return salvo
  } catch {
    /* sem armazenamento: fica no claro */
  }
  return 'claro'
}

export function useTema(): { tema: Tema; alternar: () => void } {
  const [tema, setTema] = useState<Tema>(temaSalvo)

  useEffect(() => {
    document.documentElement.dataset.tema = tema
  }, [tema])

  const alternar = useCallback(() => {
    setTema((atual) => {
      const proximo: Tema = atual === 'claro' ? 'escuro' : 'claro'
      try {
        window.localStorage.setItem(CHAVE, proximo)
      } catch {
        /* a escolha vale só até recarregar */
      }
      return proximo
    })
  }, [])

  return { tema, alternar }
}

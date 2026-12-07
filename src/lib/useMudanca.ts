import { useEffect, useRef, useState } from 'react'

/**
 * Conta quantas vezes `valor` mudou com a tela aberta. Começa em 0, então nada anima ao abrir a
 * página: só a troca de estado depois de uma ação (enviar, aprovar, devolver). Use o número como
 * `key` para repetir o fade a cada troca.
 */
export function useMudanca(valor: string): number {
  const anterior = useRef(valor)
  const [mudancas, setMudancas] = useState(0)
  useEffect(() => {
    if (anterior.current !== valor) {
      anterior.current = valor
      setMudancas((n) => n + 1)
    }
  }, [valor])
  return mudancas
}

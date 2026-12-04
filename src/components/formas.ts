/**
 * Formas da marca. O chevron é a seta do logo; cada componente escolhe só o tamanho do recorte.
 * O primeiro item de uma sequência tem o lado esquerdo reto.
 */
export function formaChevron(recorte: number, primeiro = false): string {
  const ponta = `polygon(0 0, calc(100% - ${recorte}px) 0, 100% 50%, calc(100% - ${recorte}px) 100%, 0 100%`
  return primeiro ? `${ponta})` : `${ponta}, ${recorte}px 50%)`
}

/** Triângulo apontando para baixo: o marcador "hoje" da rota de marcos. */
export const TRIANGULO_ABAIXO = 'polygon(0 0, 100% 0, 50% 100%)'

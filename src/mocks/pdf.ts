/**
 * Gera um PDF mínimo, de uma página, para as evidências de exemplo. Só existe no protótipo:
 * no MVP o arquivo real vem do armazenamento.
 */
export function pdfDeDemonstracao(linhas: string[]): Uint8Array<ArrayBuffer> {
  const escapar = (t: string) => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  const texto = linhas
    .map((linha, i) => `BT /F1 ${i === 0 ? 16 : 11} Tf 56 ${780 - i * 24} Td (${escapar(linha)}) Tj ET`)
    .join('\n')
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]

  let corpo = '%PDF-1.4\n'
  const posicoes = objetos.map((objeto, i) => {
    const posicao = corpo.length
    corpo += `${i + 1} 0 obj\n${objeto}\nendobj\n`
    return posicao
  })
  const inicioXref = corpo.length
  corpo += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
  corpo += posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
  corpo += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`

  // Um byte por caractere (Latin-1 cobre os acentos do português na WinAnsiEncoding).
  return Uint8Array.from(corpo, (c) => (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63))
}

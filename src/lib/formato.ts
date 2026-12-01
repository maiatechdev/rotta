/** 1840 vira "1,8 MB"; 312 vira "312 KB". */
export function formatarTamanho(kb: number): string {
  if (kb < 1024) return `${kb} KB`
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`
}

import logoNegativo from '@/assets/brand/rotta-logo-negativo.webp'

/** Chevrons da marca em escala de cartaz: entram em sequência uma vez, com um único laranja. */
function Chevrons() {
  const base = 'motion-safe:animate-[entra_700ms_cubic-bezier(0.16,1,0.3,1)_both]'
  return (
    <svg aria-hidden viewBox="0 0 240 96" className="h-auto w-full max-w-[400px]" fill="none" strokeWidth="8" strokeLinecap="square">
      <path className={base} style={{ animationDelay: '0ms' }} d="M16 16 L48 48 L16 80" stroke="var(--on-azul-principal)" strokeOpacity="0.35" />
      <path className={base} style={{ animationDelay: '120ms' }} d="M72 16 L104 48 L72 80" stroke="var(--on-azul-principal)" strokeOpacity="0.55" />
      <path className={base} style={{ animationDelay: '240ms' }} d="M128 16 L160 48 L128 80" stroke="var(--on-azul-principal)" strokeOpacity="0.8" />
      <path className={base} style={{ animationDelay: '360ms' }} d="M184 16 L216 48 L184 80" stroke="var(--acento)" />
    </svg>
  )
}

/** Lado da marca na tela de entrada: logo, a seta da Rotta e o posicionamento. */
export function PainelMarca() {
  return (
    <aside aria-label="Rotta" className="flex flex-col justify-between gap-12 bg-azul-principal p-10 text-on-azul-principal max-md:hidden">
      <img src={logoNegativo} alt="Rotta" className="h-14 w-auto self-start mix-blend-lighten" />
      <div className="flex flex-col gap-6">
        <Chevrons />
        <p className="m-0 max-w-sm text-[34px] font-bold leading-[42px]">PD&I no rumo, do contrato à prestação de contas.</p>
      </div>
    </aside>
  )
}

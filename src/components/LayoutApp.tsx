import iconeNegativo from '@/assets/brand/rotta-icone-negativo.webp'
import logoNegativo from '@/assets/brand/rotta-logo-negativo.webp'
import { SeletorPapel } from '@/features/sessao/SeletorPapel'
import { useSessao } from '@/features/sessao/sessao'
import { useProjetos } from '@/features/projetos/consultas'
import { cn } from '@/lib/cn'
import { diasEntre, formatarData, HOJE_DEMO } from '@/lib/datas'
import { useTema } from '@/lib/tema'
import { FolderOpen, LayoutDashboard, LogOut, Moon, Sun, Users, type LucideIcon } from 'lucide-react'
import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import type { Papel } from '@/domain/tipos'
import { Botao } from './Botao'
import { Carregando } from './EstadoTela'

interface ItemMenu {
  para: string
  rotulo: string
  Icone: LucideIcon
  papeis: Papel[]
}

const MENU: ItemMenu[] = [
  { para: '/visao-geral', rotulo: 'Visão geral', Icone: LayoutDashboard, papeis: ['GestorPMO'] },
  { para: '/projetos', rotulo: 'Projetos', Icone: FolderOpen, papeis: ['GestorPMO', 'Pesquisador', 'RepresentanteEmpresa'] },
  { para: '/organizacao', rotulo: 'Organização', Icone: Users, papeis: ['GestorPMO'] },
]

/** Chevron cheio do item ativo: o laranja do menu, só preenchimento. */
function ChevronAtivo() {
  return (
    <svg aria-hidden viewBox="0 0 12 16" className="ml-auto h-4 w-3 shrink-0 fill-acento max-lg:hidden">
      <path d="M0 0 L12 8 L0 16 Z" />
    </svg>
  )
}

/** Rodapé do menu: a prestação de contas mais próxima, sempre à vista para quem acompanha o prazo. */
function ProximaPrestacao() {
  const consulta = useProjetos()
  const proxima = (consulta.data ?? [])
    .filter((p) => p.status !== 'Concluído' && p.proximaPrestacaoContas >= HOJE_DEMO)
    .sort((a, b) => a.proximaPrestacaoContas.localeCompare(b.proximaPrestacaoContas))[0]
  if (!proxima) return null
  const dias = diasEntre(HOJE_DEMO, proxima.proximaPrestacaoContas)
  return (
    <div className="relative mt-auto max-lg:hidden">
      <p className="m-0 text-xs text-on-azul-principal/80">Próxima prestação de contas</p>
      <p className="m-0 mt-1 flex items-baseline gap-2">
        <span className="numero-display text-[40px]">{dias}</span>
        <span className="font-semibold">{dias === 1 ? 'dia' : 'dias'}</span>
      </p>
      <p className="m-0 mt-1 text-xs text-on-azul-principal/80">
        {proxima.financiador} · <span className="numeros font-normal">{formatarData(proxima.proximaPrestacaoContas)}</span>
      </p>
    </div>
  )
}

export function LayoutApp() {
  const { usuario, sair } = useSessao()
  const { tema, alternar } = useTema()
  if (!usuario) return null

  return (
    <div className="grid min-h-screen grid-cols-[64px_minmax(0,1fr)] lg:grid-cols-[224px_minmax(0,1fr)] print:block">
      <aside className="relative flex flex-col gap-6 overflow-hidden border-r border-line bg-azul-principal p-2 text-on-azul-principal print:hidden lg:p-4">
        <img src={logoNegativo} alt="Rotta" className="hidden h-10 w-auto self-start mix-blend-lighten lg:block" />
        <img src={iconeNegativo} alt="Rotta" className="h-8 w-auto self-center mix-blend-lighten lg:hidden" />
        <nav aria-label="Principal">
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {MENU.filter((item) => item.papeis.includes(usuario.papel)).map(({ para, rotulo, Icone }) => (
              <li key={para}>
                <NavLink
                  to={para}
                  title={rotulo}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-center gap-2 rounded-md px-3 py-2 font-medium no-underline hover:bg-white/10 max-lg:px-0 lg:justify-start',
                      isActive ? 'bg-white/15 text-on-azul-principal' : 'text-on-azul-principal/85',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icone aria-hidden size={18} strokeWidth={1.75} />
                      <span className="max-lg:sr-only">{rotulo}</span>
                      {isActive && <ChevronAtivo />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div aria-hidden className="padrao-chevrons pointer-events-none absolute inset-x-0 bottom-0 h-1/3 opacity-60 [background-position:right_-24px_bottom] max-lg:hidden" />
        {usuario.papel !== 'Pesquisador' && <ProximaPrestacao />}
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-raised px-6 py-2 print:hidden">
          <SeletorPapel />
          <div className="flex items-center gap-4">
          <div className="text-right leading-5">
            <div className="whitespace-nowrap text-[13px] font-semibold">{usuario.nome}</div>
            <div className="whitespace-nowrap text-xs text-muted">{usuario.cargo}</div>
          </div>
          <Botao
            variante="texto"
            onClick={alternar}
            aria-label={tema === 'claro' ? 'Usar tema escuro' : 'Usar tema claro'}
          >
            {tema === 'claro' ? <Moon aria-hidden size={18} strokeWidth={1.75} /> : <Sun aria-hidden size={18} strokeWidth={1.75} />}
          </Botao>
          <Botao variante="texto" onClick={sair}>
            <LogOut aria-hidden size={16} strokeWidth={1.75} />
            Sair
          </Botao>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-6 print:p-0">
          <Suspense fallback={<Carregando />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

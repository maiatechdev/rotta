import { LayoutApp } from '@/components/LayoutApp'
import { Carregando } from '@/components/EstadoTela'
import { NaoEncontrada } from '@/components/NaoEncontrada'
import { ExigeLogin, ExigePapel, paginaInicialDo, SessaoProvider, useSessao } from '@/features/sessao/sessao'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

// Cada tela vira um pacote próprio, baixado só quando alguém navega até ela.
const Entrar = lazy(() => import('@/features/sessao/Entrar').then((m) => ({ default: m.Entrar })))
const AceitarConvite = lazy(() => import('@/features/sessao/AceitarConvite').then((m) => ({ default: m.AceitarConvite })))
const VisaoGeral = lazy(() => import('@/features/projetos/VisaoGeral').then((m) => ({ default: m.VisaoGeral })))
const Projetos = lazy(() => import('@/features/projetos/Projetos').then((m) => ({ default: m.Projetos })))
const NovoProjeto = lazy(() => import('@/features/projetos/NovoProjeto').then((m) => ({ default: m.NovoProjeto })))
const Workspace = lazy(() => import('@/features/projetos/Workspace').then((m) => ({ default: m.Workspace })))
const Entrega = lazy(() => import('@/features/entregas/Entrega').then((m) => ({ default: m.Entrega })))
const Relatorio = lazy(() => import('@/features/relatorio/Relatorio').then((m) => ({ default: m.Relatorio })))
const Organizacao = lazy(() => import('@/features/organizacao/Organizacao').then((m) => ({ default: m.Organizacao })))
// Rota de desenvolvedor: o kit de componentes não entra no pacote publicado.
const Kit = import.meta.env.DEV ? lazy(() => import('@/features/kit/Kit').then((m) => ({ default: m.Kit }))) : null

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: 0 } },
})

function Inicio() {
  const { usuario } = useSessao()
  return <Navigate to={usuario ? paginaInicialDo(usuario.papel) : '/entrar'} replace />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <SessaoProvider>
          <Routes>
            {Kit && (
              <Route
                path="/kit"
                element={
                  <Suspense fallback={null}>
                    <Kit />
                  </Suspense>
                }
              />
            )}
            <Route
              path="/entrar"
              element={
                <Suspense fallback={<Carregando />}>
                  <Entrar />
                </Suspense>
              }
            />
            <Route
              path="/convite"
              element={
                <Suspense fallback={<Carregando />}>
                  <AceitarConvite />
                </Suspense>
              }
            />
            <Route element={<ExigeLogin />}>
              <Route element={<LayoutApp />}>
                <Route index element={<Inicio />} />
                <Route element={<ExigePapel papeis={['GestorPMO']} />}>
                  <Route path="visao-geral" element={<VisaoGeral />} />
                  <Route path="projetos/novo" element={<NovoProjeto />} />
                  <Route path="projetos/:projetoId/relatorio" element={<Relatorio />} />
                  <Route path="organizacao" element={<Organizacao />} />
                </Route>
                <Route path="projetos" element={<Projetos />} />
                <Route path="projetos/:projetoId" element={<Workspace />} />
                <Route path="projetos/:projetoId/entregas/:entregaId" element={<Entrega />} />
                <Route path="*" element={<NaoEncontrada />} />
              </Route>
            </Route>
          </Routes>
        </SessaoProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

import { LayoutApp } from '@/components/LayoutApp'
import { TelaPendente } from '@/components/TelaPendente'
import { Entrega } from '@/features/entregas/Entrega'
import { Organizacao } from '@/features/organizacao/Organizacao'
import { Relatorio } from '@/features/relatorio/Relatorio'
import { NovoProjeto } from '@/features/projetos/NovoProjeto'
import { Projetos } from '@/features/projetos/Projetos'
import { VisaoGeral } from '@/features/projetos/VisaoGeral'
import { Workspace } from '@/features/projetos/Workspace'
import { Entrar } from '@/features/sessao/Entrar'
import { ExigeLogin, ExigePapel, paginaInicialDo, SessaoProvider, useSessao } from '@/features/sessao/sessao'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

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
            <Route path="/entrar" element={<Entrar />} />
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
                <Route path="*" element={<TelaPendente titulo="Página não encontrada" issue={11} />} />
              </Route>
            </Route>
          </Routes>
        </SessaoProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

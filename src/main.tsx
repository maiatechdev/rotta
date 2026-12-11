import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/index.css'

async function iniciar() {
  // API simulada (MSW) só com VITE_API_SIMULADA=true: desenvolvimento sem backend e plano B da
  // banca. A variável é trocada no build; sem ela, o import some do pacote publicado.
  if (import.meta.env.VITE_API_SIMULADA === 'true') {
    const { iniciarMocks } = await import('./mocks/navegador')
    await iniciarMocks()
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void iniciar()

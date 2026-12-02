import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/index.css'

async function iniciar() {
  // Na fase de protótipo a API REST é simulada no navegador. No MVP este passo sai.
  const { iniciarMocks } = await import('./mocks/navegador')
  await iniciarMocks()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void iniciar()

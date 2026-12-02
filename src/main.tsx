import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { iniciarMocks } from './mocks/navegador'
import './styles/index.css'

async function iniciar() {
  // Na fase de protótipo a API REST é simulada no navegador. No MVP este passo sai.
  await iniciarMocks()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void iniciar()

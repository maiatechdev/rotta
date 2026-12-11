import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * O worker do MSW fica em public/ para o modo simulado. Fora dele, o build publicado não leva
 * nada da API simulada: nem o código (o import some no build) nem este arquivo.
 */
function semWorkerDaApiSimulada(simulada: boolean): Plugin {
  let saida = 'dist'
  return {
    name: 'rotta:sem-worker-da-api-simulada',
    apply: 'build',
    configResolved(config) {
      saida = config.build.outDir
    },
    closeBundle() {
      if (!simulada) rmSync(`${saida}/mockServiceWorker.js`, { force: true })
    },
  }
}

const proxyDaApi = {
  '/api': { target: process.env.ROTTA_API ?? 'https://localhost:7210', changeOrigin: false, secure: false },
}

export default defineConfig(({ mode }) => {
  const simulada = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_SIMULADA === 'true'
  return {
    plugins: [react(), tailwindcss(), semWorkerDaApiSimulada(simulada)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    // Em desenvolvimento, /api vai para a API local (dotnet run --launch-profile https). Mesmo
    // site para o navegador, como na Vercel: o cookie de sessão é primário e não precisa de CORS.
    // A API recebe HTTPS, porque os cookies saem com Secure e o antiforgery recusa HTTP;
    // `secure: false` só aceita o certificado de desenvolvimento do ASP.NET neste proxy local.
    server: { proxy: proxyDaApi },
    // `vite preview` (testes de ponta a ponta) serve o build de produção com o mesmo encaminhamento.
    preview: { proxy: proxyDaApi },
  }
})

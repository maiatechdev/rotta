import { defineConfig, devices } from '@playwright/test'

/**
 * Com E2E_URL (por exemplo, o endereço da Vercel), os testes rodam contra o ambiente publicado,
 * sem subir API nem front. Eles mudam os dados: depois, reinicie a demo (README, "Reiniciar a demonstração").
 */
const publicado = process.env.E2E_URL

/**
 * Testes de ponta a ponta (CLAUDE.md, seção 11): o fluxo da demo contra a API real, com o build
 * de produção do front (sem API simulada nem modo demonstração). O `vite preview` encaminha
 * /api para a API em HTTPS, como a Vercel fará no ambiente publicado.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1, // o fluxo muda dados no banco: um passo depende do anterior
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: publicado ?? 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    // No Windows de desenvolvimento, usa o Chrome instalado; no CI, o Chromium do Playwright.
    ...(process.env.CI ? {} : { channel: 'chrome' }),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: publicado ? [] : [
    {
      command: 'node e2e/subir-api.mjs',
      url: 'http://localhost:5260/saude',
      timeout: 240_000,
      reuseExistingServer: false,
      stdout: 'pipe',
    },
    {
      command: 'npm run build && npx vite preview --port 4173 --strictPort',
      url: 'http://localhost:4173',
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
})

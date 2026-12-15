import { expect, test, type Browser, type Page } from '@playwright/test'
import { entrar, semViolacoesDeAcessibilidade } from './apoio'

/**
 * Telas da gestão (#61) contra a API real: convite com link e aceite, nova entrega e novo projeto.
 * Roda depois de fluxo-demo.spec.ts (ordem alfabética, um worker) e não mexe no projeto da demo.
 */
test.describe.configure({ mode: 'serial' })

const sufixo = Date.now().toString(36)
const CONVIDADA = `beatriz.${sufixo}@instituto.exemplo`
const SENHA_NOVA = 'senha-da-beatriz-2026'
let link = ''

/** Com CAPTURAS=1, guarda as telas novas em docs/design/capturas (para o PR e a documentação). */
async function capturar(page: Page, nome: string) {
  if (process.env.CAPTURAS) await page.screenshot({ path: `docs/design/capturas/${nome}.png` })
}

/** Sem sessão: um contexto novo, como outra pessoa abrindo o link no próprio navegador. */
async function semSessao(browser: Browser) {
  const contexto = await browser.newContext({ baseURL: process.env.E2E_URL ?? 'http://localhost:4173', locale: 'pt-BR' })
  return { contexto, page: await contexto.newPage() }
}

test('a gestora convida uma pesquisadora e recebe o link do convite', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto('/organizacao')
  await expect(page.getByRole('heading', { name: 'Convites pendentes' })).toBeVisible()
  await semViolacoesDeAcessibilidade(page, 'Organização')

  await page.getByRole('button', { name: 'Convidar pessoa' }).click()
  await page.getByLabel('E-mail').fill(CONVIDADA)
  const envio = page.waitForResponse((r) => r.url().endsWith('/api/organizacao/convites') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Criar convite' }).click()
  expect((await envio).status()).toBe(201)

  const campo = page.getByLabel('Link do convite')
  await expect(campo).toHaveValue(/\/convite#[\w-]{40,}$/)
  link = await campo.inputValue()
  await expect(page.getByText(/só pode ser usado uma vez/)).toBeVisible()
  await semViolacoesDeAcessibilidade(page, 'Convite criado')
  await capturar(page, 't10-convite-criado')
  await page.getByRole('button', { name: 'Concluir' }).click()

  await expect(page.getByRole('status').filter({ hasText: `Convite criado para ${CONVIDADA}.` })).toBeVisible()
  const linha = page.getByRole('row').filter({ hasText: CONVIDADA })
  await expect(linha).toContainText('Pesquisador')
  // O token só aparece na resposta da criação: a lista não o mostra.
  expect(await page.content()).not.toContain(link.split('#')[1])
})

test('a convidada cria a conta pelo link e entra com o papel do convite', async ({ browser }) => {
  const { contexto, page } = await semSessao(browser)
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Aceitar convite' })).toBeVisible()
  await semViolacoesDeAcessibilidade(page, 'Aceitar convite')
  await capturar(page, 't11-aceitar-convite')

  await page.getByLabel('Nome completo').fill('Beatriz Fontes')
  await page.getByLabel('Cargo').fill('Pesquisadora')
  await page.getByLabel('Senha (mínimo de 8 caracteres)').fill(SENHA_NOVA)
  await page.getByLabel('Repita a senha').fill(SENHA_NOVA)
  const aceite = page.waitForResponse((r) => r.url().endsWith('/api/convites/aceite'))
  await page.getByRole('button', { name: 'Criar conta' }).click()
  expect((await aceite).status()).toBe(201)

  await expect(page).toHaveURL(/\/entrar$/)
  await expect(page.getByText('Conta criada. Entre com o seu e-mail e a senha que você escolheu.')).toBeVisible()
  await expect(page.getByLabel('E-mail')).toHaveValue(CONVIDADA)
  await semViolacoesDeAcessibilidade(page, 'Entrar depois do convite')
  await page.getByLabel('Senha').fill(SENHA_NOVA)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page).toHaveURL(/\/projetos$/)
  await expect(page.getByText('Beatriz Fontes').first()).toBeVisible()
  await contexto.close()
})

test('o mesmo link não cria outra conta', async ({ browser }) => {
  const { contexto, page } = await semSessao(browser)
  await page.goto(link)
  await page.getByLabel('Nome completo').fill('Outra Pessoa')
  await page.getByLabel('Cargo').fill('Analista')
  await page.getByLabel('Senha (mínimo de 8 caracteres)').fill('outra-senha-2026')
  await page.getByLabel('Repita a senha').fill('outra-senha-2026')
  const aceite = page.waitForResponse((r) => r.url().endsWith('/api/convites/aceite'))
  await page.getByRole('button', { name: 'Criar conta' }).click()

  expect((await aceite).status()).toBe(409)
  await expect(page.getByRole('alert')).toHaveText('Este convite já foi usado. Entre com o seu e-mail e senha.')
  await contexto.close()
})

test('a gestora gera um link novo para um convite pendente', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await entrar(page, 'marina')
  await page.goto('/organizacao')
  const email = `pendente.${sufixo}@instituto.exemplo`
  await page.getByRole('button', { name: 'Convidar pessoa' }).click()
  await page.getByLabel('E-mail').fill(email)
  await page.getByRole('button', { name: 'Criar convite' }).click()
  const primeiro = await page.getByLabel('Link do convite').inputValue()
  await page.getByRole('button', { name: 'Concluir' }).click()

  const gerar = page.waitForResponse((r) => r.url().endsWith('/link'))
  await page.getByRole('button', { name: `Copiar link novo do convite de ${email}` }).click()
  expect((await gerar).status()).toBe(200)
  await expect(page.getByRole('status').filter({ hasText: `Link novo do convite de ${email}` })).toContainText('O link anterior deixou de valer.')
  const copiado = await page.evaluate(() => navigator.clipboard.readText())
  expect(copiado).toMatch(/\/convite#[\w-]{40,}$/)
  expect(copiado).not.toBe(primeiro)
  await capturar(page, 't10-convites-link-novo')
})

test('a gestora cadastra uma entrega e escolhe a responsável', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto('/projetos/soldas')
  await page.getByRole('button', { name: 'Nova entrega' }).click()
  const titulo = `Catálogo de defeitos ${sufixo}`
  await page.getByLabel('Título').fill(titulo)
  await page.getByLabel('Responsável').selectOption({ label: 'Júlia Barreto' })
  await semViolacoesDeAcessibilidade(page, 'Nova entrega')
  const envio = page.waitForResponse((r) => r.url().endsWith('/api/projetos/soldas/entregas'))
  await page.getByRole('button', { name: 'Criar entrega' }).click()

  expect((await envio).status()).toBe(201)
  await expect(page.getByText(titulo).first()).toBeVisible()
})

test('o título digitado não some quando a lista de pessoas chega depois', async ({ page }) => {
  // Rede lenta (como na Render): a lista de pesquisadores chega com o painel já preenchido.
  let liberar = () => {}
  const liberada = new Promise<void>((resolver) => (liberar = resolver))
  await page.route('**/api/pessoas', async (rota) => {
    await liberada
    await rota.continue()
  })
  await entrar(page, 'marina')
  await page.goto('/projetos/soldas')
  await page.getByRole('button', { name: 'Nova entrega' }).click()
  const titulo = `Relatório de porosidade ${sufixo}`
  await page.getByLabel('Título').fill(titulo)

  liberar()
  await expect(page.getByLabel('Responsável').locator('option', { hasText: 'Júlia Barreto' })).toBeAttached()
  await expect(page.getByLabel('Título')).toHaveValue(titulo)
  await page.getByLabel('Responsável').selectOption({ label: 'Júlia Barreto' })
  const envio = page.waitForResponse((r) => r.url().endsWith('/api/projetos/soldas/entregas'))
  await page.getByRole('button', { name: 'Criar entrega' }).click()
  expect((await envio).status()).toBe(201)
})

test('a gestora cria um projeto pelo assistente', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto('/projetos/novo')
  await semViolacoesDeAcessibilidade(page, 'Novo projeto, passo 1')
  await page.getByRole('button', { name: 'Continuar' }).click()

  const nome = `Sensor de umidade para baterias ${sufixo}`
  await page.getByLabel('Nome do projeto').fill(nome)
  await page.getByLabel('TRL atual (1 a 9)').fill('2')
  await page.getByLabel('TRL meta (1 a 9)').fill('5')
  await semViolacoesDeAcessibilidade(page, 'Novo projeto, passo 2')
  await page.getByRole('button', { name: 'Continuar' }).click()

  await page.getByRole('combobox', { name: 'Empresa parceira' }).fill('Montadora Horizonte S.A.')
  await page.getByLabel('E-mail do representante').fill(`compras.${sufixo}@horizonte.exemplo`)
  await semViolacoesDeAcessibilidade(page, 'Novo projeto, passo 3')
  const envio = page.waitForResponse((r) => r.url().endsWith('/api/projetos') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Criar projeto' }).click()

  expect((await envio).status()).toBe(201)
  await expect(page).toHaveURL(/\/projetos$/)
  await expect(page.getByRole('status').filter({ hasText: `Projeto "${nome}" criado.` })).toBeVisible()
  await expect(page.getByText(nome).first()).toBeVisible()

  // A empresa parceira enxerga o projeto novo; o representante convidado aparece em Organização.
  await page.goto('/organizacao')
  await expect(page.getByRole('row').filter({ hasText: `compras.${sufixo}@horizonte.exemplo` })).toContainText('Montadora Horizonte S.A.')
})

test('a convidada nova não abre a organização', async ({ browser }) => {
  const { contexto, page } = await semSessao(browser)
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(CONVIDADA)
  await page.getByLabel('Senha').fill(SENHA_NOVA)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/projetos$/)
  await page.goto('/organizacao')
  await expect(page).toHaveURL(/\/projetos$/) // a guarda manda de volta para a página inicial do papel
  const resposta = await page.request.get('/api/organizacao')
  expect(resposta.status()).toBe(403)
  await contexto.close()
})

import { expect, test } from '@playwright/test'
import { entrar, semViolacoesDeAcessibilidade } from './apoio'

/**
 * O fluxo da demonstração (CLAUDE.md, seção 6), de ponta a ponta, contra a API real e o banco
 * com o seed. Os passos dependem um do outro (o arquivo que Rafael envia é o que Carlos aprova),
 * por isso rodam em série. O "hoje" do servidor é 01/12/2026.
 *
 * Entrega usada: "Base de dados de ciclos de carga" (bat-e4), de Rafael, atrasada no seed, no
 * marco 2 do projeto de baterias da Montadora Horizonte.
 */
test.describe.configure({ mode: 'serial' })

const PROJETO = '/projetos/baterias'
const ENTREGA = `${PROJETO}/entregas/bat-e4`
const ARQUIVO = 'Ciclos de carga lote 1.pdf'
const CONTEUDO = pdfDeUmaPagina('Ciclos de carga, lote 1')

/** Monta um PDF válido de uma página (com a tabela xref certa), para o visualizador do navegador abrir sem erro. */
function pdfDeUmaPagina(texto: string): Buffer {
  const conteudo = `BT /F1 18 Tf 72 720 Td (${texto}) Tj ET`
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const posicoes: number[] = []
  objetos.forEach((corpo, i) => {
    posicoes.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${corpo}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
  pdf += posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}
const COMENTARIO = 'Dados conferidos, pode seguir.'

const marco2 = (page: import('@playwright/test').Page) =>
  page.getByRole('list', { name: 'Marcos do projeto' }).getByRole('listitem').filter({ hasText: 'Bancada e coleta de dados' })

test('0. a tela de entrada não tem atalhos de demonstração no build de produção', async ({ page }) => {
  test.skip(Boolean(process.env.E2E_URL), 'o ambiente da banca tem o modo demonstração ligado de propósito')
  await page.goto('/entrar')
  await expect(page.getByRole('heading', { name: 'Entrar', level: 1 })).toBeVisible()
  await expect(page.getByText('Atalhos da demonstração')).toHaveCount(0)
  await semViolacoesDeAcessibilidade(page, 'Entrar')
})

test('1. Marina vê a prestação de contas EMBRAPII e a entrega atrasada', async ({ page }) => {
  await entrar(page, 'marina')
  await expect(page).toHaveURL(/\/visao-geral$/)
  await expect(page.getByRole('heading', { name: /Prestação de contas EMBRAPII vence em \d+ dias/ })).toBeVisible()
  await expect(page.getByText(/Atrasada há \d+ dias?/).first()).toBeVisible()
  await semViolacoesDeAcessibilidade(page, 'Visão geral')
})

test('2. Marina abre o projeto e vê a linha do tempo de marcos', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto(PROJETO)
  await expect(page.getByRole('heading', { level: 1, name: /diagnóstico de baterias/i })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Marcos do projeto' }).getByRole('listitem')).toHaveCount(4)
  await expect(marco2(page)).toContainText('0 de 2 aprovadas')
  await semViolacoesDeAcessibilidade(page, 'Projeto')
})

test('3. Rafael envia um arquivo de verdade e a entrega vai para aprovação', async ({ page }) => {
  await entrar(page, 'rafael')
  await page.goto(ENTREGA)
  await expect(page.getByRole('heading', { level: 1, name: 'Base de dados de ciclos de carga' })).toBeVisible()
  await semViolacoesDeAcessibilidade(page, 'Entrega (pesquisador)')

  await page.getByRole('button', { name: 'Registrar evidência' }).click()
  await page.locator('input[type="file"]').setInputFiles({ name: ARQUIVO, mimeType: 'application/pdf', buffer: CONTEUDO })
  await page.getByLabel('Descrição curta').fill('Base de dados com os ciclos do lote 1.')
  await semViolacoesDeAcessibilidade(page, 'Registrar evidência')

  const envio = page.waitForResponse((r) => r.url().endsWith('/api/entregas/bat-e4/evidencias'))
  await page.getByRole('button', { name: 'Enviar para aprovação' }).click()
  expect((await envio).status()).toBe(201)
  await expect(page.getByText('Aguardando aprovação').first()).toBeVisible()
  await expect(page.getByText(ARQUIVO).first()).toBeVisible()
})

test('4. Carlos abre o arquivo e aprova com comentário', async ({ page }) => {
  await entrar(page, 'carlos')
  await expect(page.getByText('Base de dados de ciclos de carga').first()).toBeVisible() // "aguardando sua aprovação"
  await page.goto(ENTREGA)

  const download = page.waitForResponse((r) => r.url().includes('/api/evidencias/') && r.url().endsWith('/arquivo'))
  await page.getByRole('button', { name: /Abrir/ }).first().click()
  const resposta = await download
  expect(resposta.status()).toBe(200)
  expect(resposta.headers()['x-content-type-options']).toBe('nosniff')
  expect(Buffer.compare(await resposta.body(), CONTEUDO)).toBe(0) // o mesmo arquivo que Rafael enviou
  await semViolacoesDeAcessibilidade(page, 'Ver evidência')
  // Fecha pelo botão: o visualizador de PDF do navegador fica com o foco e não repassa o Escape.
  await page.getByRole('button', { name: 'Fechar painel' }).click()

  await page.getByLabel('Comentário da decisão').fill(COMENTARIO)
  await semViolacoesDeAcessibilidade(page, 'Entrega (empresa)')
  // Aprovar pede confirmação (#34): o primeiro clique não decide nada.
  let decisoes = 0
  page.on('request', (r) => {
    if (r.url().endsWith('/decisao')) decisoes++
  })
  const aprovar = page.getByRole('button', { name: 'Aprovar entrega' })
  await aprovar.click()
  const confirmacao = page.getByRole('group', { name: 'Aprovar "Base de dados de ciclos de carga"?' })
  await expect(confirmacao).toBeVisible()
  await expect(confirmacao.getByText(`Evidência: ${ARQUIVO}.`)).toBeVisible()
  await expect(confirmacao.getByText('Aprovar "Base de dados de ciclos de carga"?')).toBeFocused()
  await semViolacoesDeAcessibilidade(page, 'Confirmar aprovação')

  // Esc desiste: nada é enviado e o foco volta para "Aprovar entrega".
  await page.keyboard.press('Escape')
  await expect(confirmacao).toHaveCount(0)
  await expect(aprovar).toBeFocused()
  await expect(page.getByLabel('Comentário da decisão')).toHaveValue(COMENTARIO)
  expect(decisoes).toBe(0)

  await aprovar.click()
  await confirmacao.getByRole('button', { name: 'Confirmar aprovação' }).click()
  await expect(page.getByText(/Entrega aprovada\. O marco 2 tem 1 de 2 entregas aprovadas/)).toBeVisible()
  expect(decisoes).toBe(1)
  await expect(page.getByText(COMENTARIO).first()).toBeVisible()
})

test('5. Marina vê o marco avançar e o relatório com a evidência e a aprovação', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto(PROJETO)
  await expect(marco2(page)).toContainText('1 de 2 aprovadas')

  // O relatório vem montado do servidor (#62), não calculado no navegador.
  const relatorio = page.waitForResponse((r) => r.url().endsWith('/api/projetos/baterias/relatorio'))
  await page.goto(`${PROJETO}/relatorio`)
  expect((await relatorio).status()).toBe(200)
  await expect(page.getByText(ARQUIVO).first()).toBeVisible()
  await expect(page.getByText(/Aprovada por Carlos/).first()).toBeVisible()
  await semViolacoesDeAcessibilidade(page, 'Relatório')
})

test('6. representante de outra empresa abre a URL do projeto e não tem acesso', async ({ page }) => {
  await entrar(page, 'helena')
  const resposta = page.waitForResponse((r) => r.url().endsWith('/api/projetos/baterias'))
  await page.goto(PROJETO)
  expect((await resposta).status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1, name: /Você não tem acesso a este projeto/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Ver projetos' })).toBeVisible()
  // Nada do projeto vaza na tela.
  await expect(page.getByText(/diagnóstico de baterias/i)).toHaveCount(0)
  await semViolacoesDeAcessibilidade(page, 'Sem acesso')

  // Também não abre a entrega nem baixa o arquivo pelo endereço direto.
  await page.goto(ENTREGA)
  await expect(page.getByRole('heading', { level: 1, name: /Você não tem acesso a esta entrega/ })).toBeVisible()
  const arquivo = await page.request.get('/api/evidencias/ev1/arquivo')
  expect(arquivo.status()).toBe(404)
})

test('sem sessão, a rota protegida leva para Entrar e volta depois do login', async ({ page }) => {
  await page.goto(PROJETO)
  await expect(page).toHaveURL(/\/entrar$/)
  await page.getByLabel('E-mail').fill('marina@instituto.exemplo')
  await page.getByLabel('Senha').fill('rotta2026')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${PROJETO}$`))
  const cookies = await page.context().cookies()
  expect(cookies.find((c) => c.name === 'rotta.sessao')?.httpOnly).toBe(true)
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})

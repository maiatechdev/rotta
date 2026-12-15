import { expect, test } from '@playwright/test'
import { entrar } from './apoio'

/**
 * Painel da evidência pelo teclado (#37). O visualizador de PDF do navegador fica com as teclas
 * quando recebe o foco, e aí o Esc não chega ao painel. Por isso o PDF fica fora da ordem do Tab:
 * o teclado anda só pelos controles do painel, e o arquivo inteiro sai por "Baixar arquivo".
 */
test('o Tab não entra no PDF e o Esc fecha o painel da evidência', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto('/projetos/baterias/entregas/bat-e1')
  const abrir = page.getByRole('button', { name: 'Abrir Especificação de requisitos v1.pdf' })
  await abrir.click()

  const painel = page.getByRole('dialog', { name: 'Especificação de requisitos v1.pdf' })
  await expect(painel.locator('iframe')).toBeVisible()
  await expect(painel.getByRole('button', { name: 'Baixar arquivo' })).toBeVisible()

  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('IFRAME')
  }

  await page.keyboard.press('Escape')
  await expect(painel).toHaveCount(0)
  await expect(abrir).toBeFocused()
})

import { expect, test, type Page } from '@playwright/test'
import { entrar } from './apoio'

/**
 * Contraste de componente gráfico (WCAG 1.4.11, #38): o segmento vazio de uma barra de progresso
 * precisa de 3:1 contra o fundo. O axe-core não mede isso, então o teste calcula com as cores
 * da tela, nos dois temas.
 */
async function menorContrasteDosVazios(page: Page): Promise<number> {
  return page.evaluate(() => {
    const rgb = (cor: string) => (cor.match(/[\d.]+/g) ?? []).map(Number)
    const luminancia = ([r, g, b]: number[]) => {
      const canal = (v: number) => {
        const c = v / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)
    }
    const fundo = (el: Element): string => {
      for (let atual: Element | null = el.parentElement; atual; atual = atual.parentElement) {
        const cor = getComputedStyle(atual).backgroundColor
        const [, , , alfa = 1] = rgb(cor)
        if (cor !== 'transparent' && alfa > 0) return cor
      }
      return 'rgb(255, 255, 255)'
    }
    const vazios = [...document.querySelectorAll('[role="progressbar"] [data-vazio]')].filter((el) => el.getBoundingClientRect().width > 0)
    if (vazios.length === 0) return 0
    return Math.min(
      ...vazios.map((el) => {
        const a = luminancia(rgb(getComputedStyle(el).backgroundColor))
        const b = luminancia(rgb(fundo(el)))
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      }),
    )
  })
}

test('os segmentos vazios do progresso têm 3:1 contra o fundo nos dois temas', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto('/visao-geral')
  await page.getByRole('tab', { name: /Projetos ativos/ }).click()
  await expect(page.getByRole('progressbar').first()).toBeVisible()

  expect(await menorContrasteDosVazios(page)).toBeGreaterThanOrEqual(3)

  await page.getByRole('button', { name: 'Usar tema escuro' }).click()
  await expect(page.locator('html[data-tema="escuro"]')).toHaveCount(1)
  expect(await menorContrasteDosVazios(page)).toBeGreaterThanOrEqual(3)
})

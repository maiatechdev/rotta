import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Senha das contas fictícias do seed de desenvolvimento (a mesma de appsettings.Development.json). */
export const SENHA = 'rotta2026'

export const EMAIL = {
  marina: 'marina@instituto.exemplo',
  rafael: 'rafael@instituto.exemplo',
  carlos: 'carlos@empresa.exemplo',
  helena: 'helena@empresa.exemplo',
} as const

/** Entra pelo formulário, como uma pessoa faria (o build de produção não tem atalhos). */
export async function entrar(page: Page, pessoa: keyof typeof EMAIL): Promise<void> {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(EMAIL[pessoa])
  await page.getByLabel('Senha').fill(SENHA)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  // No site publicado, o primeiro login da rodada é lento: a API na Render (0,1 CPU) ainda está
  // aquecendo e a verificação da senha pesa. O botão fica em "Entrando" por mais de 5 segundos.
  await expect(page).not.toHaveURL(/\/entrar/, { timeout: process.env.E2E_URL ? 30_000 : 5_000 })
}

/**
 * axe-core com as regras WCAG 2.1 A e AA: a tela do fluxo precisa ter 0 violações
 * (CLAUDE.md, seção 11). Em caso de falha, a mensagem lista regra, impacto e elementos.
 */
export async function semViolacoesDeAcessibilidade(page: Page, tela: string): Promise<void> {
  // Espera as animações (painel lateral entrando com opacidade) terminarem: no meio da transição,
  // o axe mede cores misturadas com o fundo e acusa contraste baixo que a tela parada não tem.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const resumo = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
  expect(resumo, `violações de acessibilidade em ${tela}`).toEqual([])
}

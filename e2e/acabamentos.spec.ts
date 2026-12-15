import { expect, test } from '@playwright/test'
import { entrar } from './apoio'

/** Acabamentos do critique de 02/12 (#40). */

test('a aba do navegador diz em que tela a pessoa está', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto('/visao-geral')
  await expect(page).toHaveTitle('Visão geral · Rotta')
  await page.goto('/projetos/baterias')
  await expect(page).toHaveTitle('Sistema de diagnóstico de baterias para veículos elétricos · Rotta')
  await page.goto('/projetos/baterias/entregas/bat-e1')
  await expect(page).toHaveTitle('Levantamento de requisitos da bateria · Rotta')
})

test('o próximo prazo é o primeiro que ainda não venceu', async ({ page }) => {
  await entrar(page, 'marina')
  await page.goto('/visao-geral')
  await page.getByRole('tab', { name: 'Projetos ativos' }).click()
  const linha = page.getByRole('row').filter({ hasText: 'Sistema de diagnóstico de baterias' })
  // bat-e4 venceu em 27/11 e já aparece como atrasada; o próximo prazo é o de bat-e2, 08/12.
  await expect(linha).toContainText('08/12/2026')
  await expect(linha).not.toContainText('27/11/2026')
  await expect(linha).toContainText('1 entrega atrasada')
})

test('o pesquisador vê na lista o motivo da devolução', async ({ page }) => {
  await entrar(page, 'rafael')
  await page.goto('/projetos')
  const linha = page.getByRole('row').filter({ hasText: 'Montagem da bancada de ensaio' })
  await expect(linha).toContainText('Motivo da devolução: Faltou o diagrama de aterramento. Anexe o diagrama e envie de novo.')
})

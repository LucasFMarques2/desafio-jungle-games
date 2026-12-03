import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

const isDesktop = (projectName: string) => projectName === 'desktop-chromium'

const grid = (page: Page) => page.getByRole('list', { name: 'NFTs à venda' })

/** Nomes dos cards na ordem do grid (o link do card tem o nome do NFT). */
const cardLinks = (page: Page) => grid(page).getByRole('link')

/** Pergunta à mesma API (MSW) o que o grid deveria mostrar para a consulta. */
async function apiNames(page: Page, query = '') {
  return page.evaluate(async (search) => {
    const response = await fetch(`/api/nfts?${search}`)
    const body = (await response.json()) as { items: Array<{ name: string }> }
    return body.items.map((item) => item.name)
  }, query)
}

async function expectGridToMatchApi(page: Page, query: string) {
  const expected = await apiNames(page, query)
  if (expected.length === 0) {
    await expect(page.getByText('Nenhum NFT encontrado', { exact: true })).toBeVisible()
    return
  }
  await expect(grid(page)).toHaveAttribute('aria-busy', 'false')
  await expect(cardLinks(page)).toHaveText(expected)
}

test.describe('Início: catálogo', () => {
  test('mostra a primeira página com 9 NFTs, paginação e destaques', async ({ page }) => {
    await openApp(page)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /seja dono da\s*cultura digital/i,
    )
    await expect(cardLinks(page)).toHaveCount(9)
    await expect(cardLinks(page).first()).toHaveText('Emerald Ape #042')

    const pagination = page.getByRole('navigation', { name: 'Paginação do catálogo' })
    await expect(pagination.getByRole('link', { name: 'Página 1' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(pagination.getByRole('link', { name: 'Página anterior' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  test('paginação muda a URL, sobrevive ao refresh e ao voltar', async ({ page }) => {
    await openApp(page)
    await expect(cardLinks(page)).toHaveCount(9)

    const pagination = page.getByRole('navigation', { name: 'Paginação do catálogo' })
    await pagination.getByRole('link', { name: 'Página 2' }).click()

    await expect(page).toHaveURL(/pagina=2/)
    await expectGridToMatchApi(page, 'page=2')
    await expect(pagination.getByRole('link', { name: 'Página 2' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await page.reload()
    // Espera o app subir de novo: antes disso o MSW ainda não responde ao fetch do teste
    await expect(page.locator('#conteudo')).toBeAttached()
    await expectGridToMatchApi(page, 'page=2')

    await page.goBack()
    await expect(page).not.toHaveURL(/pagina=/)
    await expect(cardLinks(page).first()).toHaveText('Emerald Ape #042')
  })

  test('abas e ordenação refletem na URL e no grid', async ({ page }) => {
    await openApp(page)

    const tabs = page.getByRole('navigation', { name: 'Listas do catálogo' })
    await tabs.getByRole('link', { name: 'Em alta' }).click()
    await expect(page).toHaveURL(/aba=em-alta/)
    await expect(tabs.getByRole('link', { name: 'Em alta' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expectGridToMatchApi(page, 'tab=em-alta')

    await page.getByLabel('Ordenar por:').selectOption({ label: 'Menor preço' })
    await expect(page).toHaveURL(/ordem=preco-asc/)
    await expectGridToMatchApi(page, 'tab=em-alta&sort=preco-asc')
  })

  test('parâmetros inválidos na URL caem no padrão; página inexistente avisa', async ({ page }) => {
    await openApp(page, '/?pagina=abc&ordem=qualquer&aba=xyz')
    await expect(cardLinks(page).first()).toHaveText('Emerald Ape #042')

    await openApp(page, '/?pagina=99')
    await expect(page.getByText('Esta página não existe')).toBeVisible()
    await page.getByRole('link', { name: 'Ir para a última página' }).click()
    await expect(page).toHaveURL(/pagina=4/)
    await expectGridToMatchApi(page, 'page=4')
  })

  test('busca sem resultado mostra o estado vazio e permite voltar a ver tudo', async ({
    page,
  }, testInfo) => {
    await openApp(page)

    if (isDesktop(testInfo.project.name)) {
      await page.getByRole('button', { name: 'Buscar NFTs' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
    }
    const searchbox = page.getByRole('searchbox', { name: 'Buscar NFTs' })
    await searchbox.fill('nada-com-esse-nome')
    await searchbox.press('Enter')

    await expect(page).toHaveURL(/busca=nada-com-esse-nome/)
    await expect(page.getByText('Nenhum NFT encontrado', { exact: true })).toBeVisible()

    await page.getByRole('link', { name: 'Ver todos os NFTs' }).click()
    await expect(page).not.toHaveURL(/busca=/)
    await expect(cardLinks(page)).toHaveCount(9)
  })

  test('busca por nome ignora maiúsculas', async ({ page }, testInfo) => {
    await openApp(page)

    if (isDesktop(testInfo.project.name)) {
      await page.getByRole('button', { name: 'Buscar NFTs' }).click()
    }
    const searchbox = page.getByRole('searchbox', { name: 'Buscar NFTs' })
    await searchbox.fill('GOLDEN')
    await searchbox.press('Enter')

    await expect(page).toHaveURL(/busca=GOLDEN/)
    await expect(cardLinks(page)).toHaveText([
      'Golden Beat #207',
      'Golden Echo #231',
      'Golden Signal #160',
    ])
  })

  test.describe('catálogo vazio', () => {
    test.use({ mockConfig: { scenario: 'catalog-empty' } })

    test('avisa que não há NFTs à venda', async ({ page }) => {
      await openApp(page)
      await expect(page.getByText('Nenhum NFT à venda no momento')).toBeVisible()
      await expect(page.getByRole('navigation', { name: 'Paginação do catálogo' })).toHaveCount(0)
    })
  })
})

test.describe('Início: filtros', () => {
  test('desktop: coleções, redes e preço combinados, com refresh e voltar', async ({
    page,
  }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Lateral de filtros só no desktop')
    await openApp(page)
    await expect(cardLinks(page)).toHaveCount(9)

    const filters = page.getByRole('complementary', { name: 'Filtros e destaque' })

    await filters.getByRole('checkbox', { name: /^Fotografia/ }).check()
    await expect(page).toHaveURL(/colecoes=fotografia/)

    await filters.getByRole('checkbox', { name: /^Jogos/ }).check()
    await expect(page).toHaveURL(/colecoes=fotografia%2Cjogos|colecoes=fotografia,jogos/)
    await expectGridToMatchApi(page, 'collections=fotografia,jogos')

    await filters.getByRole('checkbox', { name: /^Ethereum/ }).check()
    await expect(page).toHaveURL(/redes=ethereum/)
    await expectGridToMatchApi(page, 'collections=fotografia,jogos&networks=ethereum')

    await page.reload()
    // Espera o app subir de novo: antes disso o MSW ainda não responde ao fetch do teste
    await expect(page.locator('#conteudo')).toBeAttached()
    await expect(filters.getByRole('checkbox', { name: /^Fotografia/ })).toBeChecked()
    await expect(filters.getByRole('checkbox', { name: /^Ethereum/ })).toBeChecked()
    await expectGridToMatchApi(page, 'collections=fotografia,jogos&networks=ethereum')

    await page.goBack()
    await expect(page).not.toHaveURL(/redes=/)
    await expect(filters.getByRole('checkbox', { name: /^Ethereum/ })).not.toBeChecked()
    await expectGridToMatchApi(page, 'collections=fotografia,jogos')

    await filters.getByRole('button', { name: /Limpar filtros/ }).click()
    await expect(page).not.toHaveURL(/colecoes=/)
    await expect(cardLinks(page)).toHaveCount(9)
  })

  test('desktop: faixa de preço valida e aplica mínimo e máximo', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Lateral de filtros só no desktop')
    await openApp(page)

    const filters = page.getByRole('complementary', { name: 'Filtros e destaque' })
    const min = filters.getByLabel('Mínimo', { exact: true })
    const max = filters.getByLabel('Máximo', { exact: true })
    const apply = filters.getByRole('button', { name: 'Aplicar' })
    await expect(apply).toBeEnabled()

    await min.fill('3')
    await max.fill('1')
    await apply.click()
    await expect(filters.getByRole('alert')).toHaveText(
      'O preço mínimo não pode ser maior que o máximo.',
    )
    await expect(min).toHaveAttribute('aria-invalid', 'true')

    await min.fill('1')
    await max.fill('2,5')
    await max.press('Enter')
    await expect(page).toHaveURL(/precoMin=1(&|$)/)
    await expect(page).toHaveURL(/precoMax=2\.5/)
    await expectGridToMatchApi(page, 'minPrice=1&maxPrice=2.5')

    // Os campos voltam formatados a partir da URL
    await expect(min).toHaveValue('1.00')
    await expect(max).toHaveValue('2.50')
  })

  test('mobile: painel de filtros aplica na hora e mostra o total', async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo.project.name), 'Painel de filtros é do mobile/tablet')
    await openApp(page)
    await expect(cardLinks(page)).toHaveCount(9)

    await page.getByRole('button', { name: 'Filtros', exact: true }).click()
    const sheet = page.getByRole('dialog', { name: 'Filtros' })
    await sheet.getByRole('checkbox', { name: /^Polygon/ }).check()
    await expect(page).toHaveURL(/redes=polygon/)

    const total = await page.evaluate(async () => {
      const body = (await (await fetch('/api/nfts?networks=polygon')).json()) as { total: number }
      return body.total
    })
    const label = `Ver ${total} ${total === 1 ? 'resultado' : 'resultados'}`
    await sheet.getByRole('button', { name: label }).click()
    await expect(sheet).toBeHidden()

    await expect(page.getByRole('button', { name: 'Filtros, 1 ativos' })).toBeVisible()
    await expectGridToMatchApi(page, 'networks=polygon')
  })
})

test.describe('Início: carregamento e erros', () => {
  test.describe('com a API lenta', () => {
    test.use({ mockConfig: { latency: 'slow' } })

    test('mostra skeletons e depois os NFTs', async ({ page }) => {
      await openApp(page)
      await expect(page.getByText('Carregando NFTs…')).toBeAttached()
      await expect(cardLinks(page)).toHaveCount(9, { timeout: 10_000 })
      await expect(page.getByText('Carregando NFTs…')).toHaveCount(0)
    })
  })

  test.describe('com a API do catálogo fora do ar', () => {
    test.use({ mockConfig: { failure: 'service-unavailable', failurePath: '/api/nfts' } })

    test('mostra o erro e recupera com "Tentar novamente"', async ({ page }) => {
      await openApp(page)

      // Falha transitória: o app tenta de novo sozinho (2x) antes de mostrar o erro
      const error = page.getByRole('alert').filter({ hasText: 'Não foi possível carregar os NFTs' })
      await expect(error).toBeVisible({ timeout: 15_000 })
      await expect(error).toContainText('instável')

      await page.evaluate(() => window.__KURIO_MOCKS__?.setConfig({ failure: 'none' }))
      await error.getByRole('button', { name: 'Tentar novamente' }).click()

      await expect(cardLinks(page)).toHaveCount(9)
      await expect(error).toHaveCount(0)
    })
  })
})

test.describe('Início: carrossel de destaques', () => {
  test('gira sozinho, pausa com o mouse e troca manualmente', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Hover só faz sentido com mouse')
    await page.clock.install()
    await openApp(page)

    const carousel = page.getByRole('region', { name: 'NFTs em destaque' })
    const dot = (index: number) =>
      carousel.getByRole('button', { name: `Mostrar destaque ${index}:` })
    await expect(dot(1)).toHaveAttribute('aria-current', 'true')

    // Rotação automática (6 s por slide)
    await page.mouse.move(0, 0)
    await page.clock.runFor(6_500)
    await expect(dot(2)).toHaveAttribute('aria-current', 'true')

    // Mouse em cima: pausa
    await carousel.hover()
    await page.clock.runFor(13_000)
    await expect(dot(2)).toHaveAttribute('aria-current', 'true')

    // Troca manual
    await dot(3).click()
    await expect(dot(3)).toHaveAttribute('aria-current', 'true')
    await expect(carousel.getByRole('link', { name: 'Ver Neon Vessel #552' })).toBeVisible()
  })

  test('botão de pausa interrompe a rotação automática', async ({ page }) => {
    await page.clock.install()
    await openApp(page)

    const carousel = page.getByRole('region', { name: 'NFTs em destaque' })
    await carousel.getByRole('button', { name: 'Pausar rotação automática' }).click()
    await expect(carousel.getByRole('button', { name: 'Retomar rotação automática' })).toBeVisible()

    // Tira o foco do carrossel para garantir que a pausa vem do botão
    await page.locator('body').click({ position: { x: 1, y: 1 } })
    await page.mouse.move(0, 0)
    await page.clock.runFor(13_000)
    await expect(carousel.getByRole('button', { name: /^Mostrar destaque 1:/ })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  test('com "reduzir movimento" não gira sozinho nem mostra o botão de pausa', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openApp(page)

    const carousel = page.getByRole('region', { name: 'NFTs em destaque' })
    await expect(carousel.getByRole('button', { name: /^Mostrar destaque 1:/ })).toBeVisible()
    await expect(carousel.getByRole('button', { name: /rotação automática/ })).toHaveCount(0)
  })

  test('destaque lateral leva para a página do NFT', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Card de destaque fica na lateral do desktop')
    await openApp(page)

    await page
      .getByRole('complementary', { name: 'Filtros e destaque' })
      .getByRole('link', { name: 'Sage Nomad #009' })
      .click()
    await expect(page).toHaveURL(/\/nft\/sage-nomad-009$/)
  })
})

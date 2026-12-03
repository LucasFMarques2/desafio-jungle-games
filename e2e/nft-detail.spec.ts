import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

const isDesktop = (projectName: string) => projectName === 'desktop-chromium'

interface Edition {
  id: string
  label: string
  available: number
  priceEth: string
}
interface Detail {
  id: string
  name: string
  editions: Edition[]
}

/** Procura no catálogo simulado um NFT que atenda à condição (os dados são determinísticos). */
async function findNft(page: Page, condition: 'multi-edition' | 'sold-out'): Promise<Detail> {
  const found = await page.evaluate(async (wanted) => {
    const list = await (await fetch('/api/nfts?perPage=48')).json()
    for (const item of list.items as Array<{ id: string; available: number }>) {
      if (wanted === 'sold-out' && item.available !== 0) continue
      const detail = await (await fetch(`/api/nfts/${item.id}`)).json()
      const inStock = detail.editions.filter(
        (edition: { available: number }) => edition.available > 1,
      )
      if (wanted === 'sold-out' || inStock.length >= 2) return detail
    }
    return null
  }, condition)
  expect(found, `nenhum NFT ${condition} nos dados simulados`).not.toBeNull()
  return found as Detail
}

test.describe('Detalhe do NFT', () => {
  test('acesso direto pela URL abre o NFT', async ({ page }) => {
    await openApp(page, '/nft/emerald-ape-042')

    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
    await expect(page).toHaveTitle(/Emerald Ape #042/)
    await expect(
      page
        .getByRole('radiogroup')
        .or(page.getByRole('group', { name: 'Edição:' }))
        .first(),
    ).toBeVisible()
  })

  test('NFT inexistente mostra 404 e leva de volta ao catálogo', async ({ page }) => {
    await openApp(page, '/nft/nao-existe-999')

    await expect(page.getByRole('heading', { name: 'NFT não encontrado' })).toBeVisible()
    await page.getByRole('link', { name: 'Ver todos os NFTs' }).click()
    await expect(page).toHaveURL(/\/#catalogo$/)
  })

  test('card do catálogo abre o detalhe', async ({ page }) => {
    await openApp(page)
    await page
      .getByRole('list', { name: 'NFTs à venda' })
      .getByRole('link', { name: 'Sage Nomad #009' })
      .click()
    await expect(page).toHaveURL(/\/nft\/sage-nomad-009$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Sage Nomad #009' })).toBeVisible()
  })

  test('edição escolhida vai para a URL e sobrevive ao refresh', async ({ page }) => {
    await openApp(page)
    const nft = await findNft(page, 'multi-edition')
    const target = nft.editions.filter((edition) => edition.available > 1)[1] as Edition

    await openApp(page, `/nft/${nft.id}`)
    const option = page.getByRole('radio', {
      name: new RegExp(`^${target.label.replace('/', '\\/')}`, 'i'),
    })
    await option.check({ force: true })

    await expect(page).toHaveURL(new RegExp(`edicao=${target.id}`))
    await page.reload()
    await expect(
      page.getByRole('radio', { name: new RegExp(`^${target.label.replace('/', '\\/')}`, 'i') }),
    ).toBeChecked()
  })

  test('quantidade para no estoque da edição', async ({ page }) => {
    await openApp(page)
    const nft = await findNft(page, 'multi-edition')
    const edition = nft.editions.find((item) => item.available > 1) as Edition

    await openApp(page, `/nft/${nft.id}?edicao=${edition.id}`)
    // getByRole ignora o que está escondido: pega só o seletor visível (painel ou barra do mobile)
    const stepper = page.getByRole('group', { name: 'Quantidade' })
    const plus = stepper.getByRole('button', { name: 'Aumentar quantidade' })
    const minus = stepper.getByRole('button', { name: 'Diminuir quantidade' })

    await expect(minus).toBeDisabled()
    for (let count = 1; count < edition.available; count++) await plus.click()
    await expect(plus).toBeDisabled()
    await expect(stepper.locator('output')).toHaveText(String(edition.available))
  })

  test('comprar adiciona ao carrinho', async ({ page }, testInfo) => {
    await openApp(page, '/nft/emerald-ape-042')

    if (isDesktop(testInfo.project.name)) {
      await page.getByRole('button', { name: 'Comprar', exact: true }).click()
      await expect(page).toHaveURL(/\/carrinho$/)
      await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()
    } else {
      await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
      await expect(
        page.getByRole('status').filter({ hasText: 'Adicionado ao carrinho.' }),
      ).toBeVisible()
      await page.getByRole('link', { name: 'Ver carrinho' }).click()
      await expect(page).toHaveURL(/\/carrinho$/)
    }
  })

  test('carrinho cheio em outra aba: o servidor recusa e a tela avisa', async ({
    page,
  }, testInfo) => {
    await openApp(page, '/nft/emerald-ape-042')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    // Em outra aba, o mesmo visitante já colocou todo o estoque da edição no carrinho
    await page.evaluate(async () => {
      const detail = await (await fetch('/api/nfts/emerald-ape-042')).json()
      const edition = detail.editions.find((item: { available: number }) => item.available > 0)
      await fetch('/api/cart/items', {
        method: 'POST',
        // Mesmo visitante: o carrinho é identificado pelo id que o app salvou
        headers: {
          'Content-Type': 'application/json',
          'X-Guest-Id': window.localStorage.getItem('kurio:guest-id') ?? '',
        },
        body: JSON.stringify({
          nftId: detail.id,
          editionId: edition.id,
          quantity: edition.available,
        }),
      })
    })

    const buyName = isDesktop(testInfo.project.name) ? 'Comprar' : 'Comprar NFT'
    await page.getByRole('button', { name: buyName, exact: true }).click()

    await expect(page.getByRole('alert')).toContainText('Esta edição tem só')
    await expect(page).not.toHaveURL(/\/carrinho$/)
  })

  test('NFT esgotado não deixa comprar', async ({ page }) => {
    await openApp(page)
    const nft = await findNft(page, 'sold-out')

    await openApp(page, `/nft/${nft.id}`)
    await expect(page.getByText('Edição esgotada.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Esgotado' })).toBeDisabled()
  })

  test('galeria troca a imagem e amplia em tela cheia', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Miniaturas aparecem a partir do tablet')
    await openApp(page, '/nft/emerald-ape-042')

    const thumbnails = page.getByRole('list', { name: 'Imagens do NFT' })
    await thumbnails.getByRole('button', { name: 'Mostrar imagem 2 de 4' }).click()
    await expect(thumbnails.getByRole('button', { name: 'Mostrar imagem 2 de 4' })).toHaveAttribute(
      'aria-current',
      'true',
    )

    const zoom = page.getByRole('button', { name: 'Ampliar imagem' })
    await zoom.click()
    const dialog = page.getByRole('dialog', { name: /Emerald Ape #042: imagem 2 de 4/ })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(zoom).toBeFocused()
  })

  test('link das avaliações abre a aba de avaliações', async ({ page }, testInfo) => {
    await openApp(page, '/nft/emerald-ape-042')

    const trigger = isDesktop(testInfo.project.name)
      ? page.getByRole('button', { name: /19 avaliações de colecionadores/ })
      : page.getByRole('button', { name: /avaliações, ver todas/ })
    await trigger.click()

    await expect(
      page.getByRole('tab', { name: /Avaliações de colecionadores \(19\)/ }),
    ).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByText('Mostrando as 3 avaliações mais recentes de 19.')).toBeVisible()
  })

  test('sugestões abaixo do detalhe levam para outro NFT', async ({ page }) => {
    await openApp(page, '/nft/emerald-ape-042')

    const section = page.getByRole('region', { name: /Mais desta coleção|Você também pode gostar/ })
    // Sempre completa 5 sugestões (coleção primeiro, depois os mais recentes)
    await expect(section.getByRole('link')).toHaveCount(5)
    const first = section.getByRole('link').first()
    const name = (await first.textContent()) ?? ''
    await first.click()

    await expect(page).toHaveURL(/\/nft\/[a-z0-9-]+$/)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  })
})

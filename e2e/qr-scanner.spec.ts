import { expect, openApp, test } from './fixtures'

/**
 * Leitor de QR do botão central (mobile). No navegador de teste não há câmera,
 * então o caminho testado é o da alternativa: escolher uma foto do QR code.
 */
test.describe('Leitor de QR code', () => {
  test.skip(({ isMobile }) => !isMobile, 'O botão central só existe no mobile')

  test('sem câmera, explica o problema e oferece a foto', async ({ page }) => {
    await openApp(page)
    await page.getByRole('button', { name: 'Ler QR code de um NFT' }).click()

    const dialog = page.getByRole('dialog', { name: 'Ler QR code' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('status')).toContainText(
      /permissão|Não encontramos uma câmera|Não foi possível abrir a câmera/,
    )
    await expect(dialog.getByText('Escolher foto do QR code')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('foto do QR de um NFT abre o detalhe dele', async ({ page }) => {
    // O QR aparece no detalhe a partir do tablet: tira uma "foto" dele em tela larga
    await page.setViewportSize({ width: 1280, height: 900 })
    await openApp(page, '/nft/sage-nomad-009')
    const qrImage = await page.getByRole('img', { name: 'QR code do Sage Nomad #009' }).screenshot()

    await page.setViewportSize({ width: 390, height: 844 })
    await openApp(page)
    await page.getByRole('button', { name: 'Ler QR code de um NFT' }).click()

    await page
      .getByRole('dialog', { name: 'Ler QR code' })
      .locator('input[type="file"]')
      .setInputFiles({ name: 'qr.png', mimeType: 'image/png', buffer: qrImage })

    await expect(page).toHaveURL(/\/nft\/sage-nomad-009$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Sage Nomad #009' })).toBeVisible()
  })

  test('foto sem QR avisa e continua no leitor', async ({ page }) => {
    await openApp(page)
    // Uma imagem qualquer (a arte de um NFT), sem QR code
    const artwork = await page.request.get('/images/nfts/emerald-ape-240.webp')

    await page.getByRole('button', { name: 'Ler QR code de um NFT' }).click()
    const dialog = page.getByRole('dialog', { name: 'Ler QR code' })
    await dialog.locator('input[type="file"]').setInputFiles({
      name: 'arte.webp',
      mimeType: 'image/webp',
      buffer: await artwork.body(),
    })

    await expect(dialog.getByRole('alert')).toContainText('Não encontramos um QR code')
    await expect(page).not.toHaveURL(/\/nft\//)
  })
})

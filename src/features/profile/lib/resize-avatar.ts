/** Tipos aceitos e limite do arquivo original (a versão enviada é reduzida antes). */
export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp']
export const AVATAR_MAX_FILE_BYTES = 5 * 1024 * 1024
const AVATAR_SIZE = 256

export class AvatarFileError extends Error {}

/**
 * Recorta a imagem em quadrado (centro) e reduz para 256 px em WebP.
 * Fica leve para o banco simulado (localStorage) e para o header.
 */
export async function resizeAvatar(file: File): Promise<string> {
  if (!AVATAR_TYPES.includes(file.type)) {
    throw new AvatarFileError('Envie uma imagem PNG, JPG ou WebP.')
  }
  if (file.size > AVATAR_MAX_FILE_BYTES) {
    throw new AvatarFileError('A imagem pode ter no máximo 5 MB.')
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new AvatarFileError('Não foi possível ler esta imagem.')
  }

  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_SIZE
  canvas.height = AVATAR_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new AvatarFileError('Não foi possível processar a imagem.')
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  )
  bitmap.close()

  const webp = canvas.toDataURL('image/webp', 0.85)
  // Navegadores sem WebP no canvas devolvem PNG: aí usa JPEG, que é menor
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85)
}

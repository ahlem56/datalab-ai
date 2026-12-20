import { MAX_IMAGE_BYTES } from './config'
import type { PreparedImage } from './types'
export async function validateImageFile(file: File): Promise<string> {
  if (!file.size || file.size > MAX_IMAGE_BYTES) throw new Error('Choose a nonempty image of at most 10 MB.')
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  if (!jpeg && !png && !webp) throw new Error('Unsupported image contents. Choose JPG, PNG, or WebP.')
  return jpeg ? 'image/jpeg' : png ? 'image/png' : 'image/webp'
}
export async function prepareImage(file: File): Promise<PreparedImage> {
  await validateImageFile(file)
  const url = URL.createObjectURL(file)
  const element = new Image()
  try {
    element.src = url
    await element.decode()
    if (!element.naturalWidth || !element.naturalHeight) throw new Error('Empty image')
    return { element, url, name: file.name, size: file.size, width: element.naturalWidth, height: element.naturalHeight,
      dispose: () => { URL.revokeObjectURL(url); element.removeAttribute('src') } }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('This file cannot be decoded as an image. It may be damaged.')
  }
}

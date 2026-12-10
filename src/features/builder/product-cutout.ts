import * as THREE from "three"

/**
 * Converts a PNG's alpha into a grayscale texture for the 3D guide and ID mask.
 * The product preview links to the same foreground pixels that the photo generator receives.
 * @param image - The decoded product preview image.
 */
export function productAlphaMask(image: HTMLImageElement): THREE.Texture | null {
  const canvas = document.createElement("canvas")
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext("2d", { willReadFrequently: true })

  if (!context) {
    return null
  }

  context.drawImage(image, 0, 0)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  let transparent = false

  for (let i = 0; i < pixels.data.length; i += 4) {
    const alpha = pixels.data[i + 3]

    transparent ||= alpha < 255
    pixels.data[i] = alpha
    pixels.data[i + 1] = alpha
    pixels.data[i + 2] = alpha
    pixels.data[i + 3] = 255
  }

  if (!transparent) {
    return null
  }

  context.putImageData(pixels, 0, 0)
  const mask = new THREE.CanvasTexture(canvas)

  mask.userData.shared = true

  return mask
}

import * as THREE from "three"

import { PRODUCTS } from "@/lib/constants"
import { productAlphaMask } from "./product-cutout"

/** The address of each uploaded product's cropped image, by the product's id (see {@link setProductImages}). */
const addresses = new Map<string, string>()
/** The images loaded so far, by address. */
const textures = new Map<string, THREE.Texture>()
/** In-flight image loads, by address. */
const pending = new Map<string, Promise<void>>()
/** Called when an image has loaded, so a scene drawn without it draws again with it. */
const listeners = new Set<() => void>()

/**
 * Tells the 3D view where each uploaded product's image is, and starts loading the new ones. The address changes with
 * the image, so a changed crop is loaded afresh.
 * @param products - The products, with the address of their cropped images.
 */
export function setProductImages(products: { id: string; imageUrl: string }[]) {
  for (const { id, imageUrl } of products) {
    addresses.set(id, imageUrl)

    if (!textures.has(imageUrl)) {
      textures.set(imageUrl, new THREE.Texture())
      const preview = new URL(imageUrl, window.location.href)

      preview.searchParams.set(PRODUCTS.cutout.query, "true")
      const load = new THREE.TextureLoader().loadAsync(preview.href).then((texture) => {
        texture.userData.cutoutMask = productAlphaMask(texture.image)
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 8
        // Kept for good, so freeing a room doesn't free the image the next room draws (see `isShared` in look-3d).
        texture.userData.shared = true
        textures.set(imageUrl, texture)
        listeners.forEach((listener) => listener())
      }).catch(() => {
        textures.delete(imageUrl)
      }).finally(() => {
        pending.delete(imageUrl)
      })

      pending.set(imageUrl, load)
    }
  }
}

/**
 * Waits for the known images of products in a room before capturing the scene.
 * @param items - The room's items, which may have an uploaded product.
 */
export async function prepareProductTextures(items: readonly { productId?: string | null }[]) {
  const loads = items.flatMap(({ productId }) => {
    const address = productId ? addresses.get(productId) : undefined
    const load = address ? pending.get(address) : undefined

    return load ? [load] : []
  })

  await Promise.all(loads)
}

/**
 * The image of an uploaded product, once it has loaded.
 * @param id - The product's id.
 * @returns The texture, or null while it is not known or not loaded yet (the object is then drawn in its color).
 */
export function productTexture(id: string) {
  const address = addresses.get(id)
  const texture = address ? textures.get(address) : undefined

  return texture?.image ? texture : null
}

/**
 * Asks to be told when an image has loaded.
 * @param listener - Called then.
 * @returns A function that stops it.
 */
export function onProductImageLoaded(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

import { PRODUCTS } from "@/lib/constants"

/** A rectangle on a photo, as shares of the photo's width and height (0 to 1 from its top-left corner). */
export type Rect = { x: number; y: number; width: number; height: number }

/** The color a product starts in when nothing of its part is marked yet. */
const NEUTRAL = "#C9A27E"

/**
 * The size the photo is marked at: its longest side at most the working edge.
 * @param width - The photo's width in pixels.
 * @param height - The photo's height in pixels.
 */
export function workingSize(width: number, height: number) {
  const scale = Math.min(1, PRODUCTS.workingEdge / Math.max(width, height))

  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/**
 * The rectangle between two points of a drag, kept inside the photo.
 * @param from - Where the drag started, as shares of the photo.
 * @param to - Where it is now.
 * @returns The rectangle, or null when it is too small to be a mark (a click).
 */
export function rectBetween(from: { x: number; y: number }, to: { x: number; y: number }): Rect | null {
  const clamp = (value: number) => Math.min(1, Math.max(0, value))
  const [left, right] = [clamp(Math.min(from.x, to.x)), clamp(Math.max(from.x, to.x))]
  const [top, bottom] = [clamp(Math.min(from.y, to.y)), clamp(Math.max(from.y, to.y))]

  if (right - left < PRODUCTS.minMark || bottom - top < PRODUCTS.minMark) {
    return null
  }

  return { x: left, y: top, width: right - left, height: bottom - top }
}

/**
 * Draws the marked rectangles over a canvas, each in its own color; the active one is outlined thicker.
 * @param context - The overlay canvas's context.
 * @param size - The canvas's width and height in pixels.
 * @param rects - The rectangle of each part (null while it is not drawn yet).
 * @param colors - The color of each part (as #RRGGBB).
 * @param active - The part being worked on.
 */
export function paintRects(context: CanvasRenderingContext2D, size: { width: number; height: number }, rects: readonly (Rect | null)[], colors: readonly string[], active: number) {
  context.clearRect(0, 0, size.width, size.height)

  rects.forEach((rect, index) => {
    if (!rect) {
      return
    }

    const [x, y, width, height] = [rect.x * size.width, rect.y * size.height, rect.width * size.width, rect.height * size.height]

    context.fillStyle = `${colors[index]}55`
    context.fillRect(x, y, width, height)
    context.strokeStyle = colors[index]
    context.lineWidth = Math.max(2, size.width / (index === active ? 160 : 320))
    context.strokeRect(x, y, width, height)
  })
}

/**
 * The average color of a rectangle of the photo.
 * @param photo - The photo's pixels at the marking size.
 * @param rect - The rectangle.
 * @returns The color as #RRGGBB; a neutral wood when the rectangle holds no pixel.
 */
export function averageColor(photo: ImageData, rect: Rect) {
  const [left, top] = [Math.floor(rect.x * photo.width), Math.floor(rect.y * photo.height)]
  const [right, bottom] = [Math.min(photo.width, Math.ceil((rect.x + rect.width) * photo.width)), Math.min(photo.height, Math.ceil((rect.y + rect.height) * photo.height))]
  const sum = [0, 0, 0]
  let count = 0

  for (let row = top; row < bottom; row++) {
    for (let column = left; column < right; column++) {
      const at = (row * photo.width + column) * 4

      sum[0] += photo.data[at]
      sum[1] += photo.data[at + 1]
      sum[2] += photo.data[at + 2]
      count++
    }
  }

  if (count === 0) {
    return NEUTRAL
  }

  return `#${sum.map((channel) => Math.round(channel / count).toString(16).padStart(2, "0")).join("").toUpperCase()}`
}

/**
 * Crops a rectangle out of the photo, at the photo's own resolution (at most the crop edge), as a JPEG.
 * @param photo - The photo.
 * @param rect - The rectangle.
 * @returns The image, or null when the browser can't make one.
 */
export async function cropRect(photo: HTMLImageElement, rect: Rect): Promise<Blob | null> {
  const source = { x: rect.x * photo.naturalWidth, y: rect.y * photo.naturalHeight, width: rect.width * photo.naturalWidth, height: rect.height * photo.naturalHeight }
  const shrink = Math.min(1, PRODUCTS.cropEdge / Math.max(source.width, source.height))
  const canvas = document.createElement("canvas")

  canvas.width = Math.max(1, Math.round(source.width * shrink))
  canvas.height = Math.max(1, Math.round(source.height * shrink))
  canvas.getContext("2d")!.drawImage(photo, source.x, source.y, source.width, source.height, 0, 0, canvas.width, canvas.height)

  return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", PRODUCTS.cropQuality))
}

/**
 * The whole photo as a JPEG at the crop edge or smaller: the source kept with a product, so it can be marked again.
 * @param photo - The photo.
 */
export async function wholePhoto(photo: HTMLImageElement): Promise<Blob | null> {
  return await cropRect(photo, { x: 0, y: 0, width: 1, height: 1 })
}

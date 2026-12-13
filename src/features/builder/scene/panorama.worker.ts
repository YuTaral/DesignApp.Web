import type { ItemBox } from "../types"
import { joinFaces, panoramaBoxes } from "./panorama"

/** The cube capture and any AI layout buffers to join in the worker. */
export type PanoramaJob = {
  colors: Uint8ClampedArray[]
  size: number
  width: number
  height: number
  layout?: { ids: Uint8Array[]; masks: Uint8Array[]; items: number; minPixels: number }
}

/** The equirectangular image and its optional AI masks and boxes. */
export type PanoramaCapture = { guide: Blob; masks?: Blob; boxes: ItemBox[] }

/** The worker's side of the messages: what it receives, and how it answers. */
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<PanoramaJob>) => void) | null
  postMessage: (message: PanoramaCapture | { error: string }) => void
}

/** Joins the six rendered views and, when supplied, the AI placement data off the UI thread. */
async function capture({ colors, size, width, height, layout }: PanoramaJob): Promise<PanoramaCapture> {
  const image = new ImageData(width, height)
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext("2d")

  if (!context) {
    throw new Error("No 2D canvas in the worker")
  }

  joinFaces(colors, size, width, height, 4, image.data)
  context.putImageData(image, 0, 0)
  const guidePng = canvas.convertToBlob({ type: "image/png" })

  if (!layout) {
    return { guide: await guidePng, boxes: [] }
  }

  const idMap = new Uint8Array(width * height)
  const maskMap = new Uint8Array(width * height)
  const maskImage = new ImageData(width, height)
  const maskCanvas = new OffscreenCanvas(width, height)
  const maskContext = maskCanvas.getContext("2d")

  if (!maskContext) {
    throw new Error("No 2D mask canvas in the worker")
  }

  joinFaces(layout.ids, size, width, height, 1, idMap)
  joinFaces(layout.masks, size, width, height, 1, maskMap)

  for (let i = 0; i < maskMap.length; i++) {
    maskImage.data.set([maskMap[i], maskMap[i], maskMap[i], 255], i * 4)
  }

  maskContext.putImageData(maskImage, 0, 0)
  const [guide, masks] = await Promise.all([guidePng, maskCanvas.convertToBlob({ type: "image/png" })])

  return { guide, masks, boxes: panoramaBoxes(idMap, width, height, layout.items, layout.minPixels) }
}

scope.onmessage = (event) => {
  void capture(event.data).then((result) => scope.postMessage(result), (error: unknown) => scope.postMessage({ error: String(error) }))
}

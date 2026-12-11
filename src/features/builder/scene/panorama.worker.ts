import { joinFaces, panoramaBoxes } from "./panorama"

/**
 * What the page sends: the cube faces in colors, in object ids (for the boxes) and in mask ids (for the color
 * correction: a picture's art, screen or mirror left out), and the panorama's size.
 */
export type PanoramaJob = {
  colors: Uint8ClampedArray[]
  ids: Uint8Array[]
  masks: Uint8Array[]
  size: number
  width: number
  height: number
  items: number
  minPixels: number
}

/** The worker's side of the messages: what it receives, and how it answers. */
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<PanoramaJob>) => void) | null
  postMessage: (message: unknown) => void
}

/**
 * Joins a cube camera's faces into the 360° view, its object masks (a PNG whose red channel is each pixel's id, as
 * `renderMaskPng` makes for a photo), and finds each object's box in it, off the page's thread: the 8 million pixels took
 * the page about 6 seconds, during which it couldn't respond. Answers with the PNGs and the boxes, or an error.
 */
scope.onmessage = (event) => {
  const { colors, ids, masks, size, width, height, items, minPixels } = event.data
  const image = new ImageData(width, height)
  const idMap = new Uint8Array(width * height)
  const maskMap = new Uint8Array(width * height)
  const maskImage = new ImageData(width, height)
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext("2d")
  const maskCanvas = new OffscreenCanvas(width, height)
  const maskContext = maskCanvas.getContext("2d")

  if (!context || !maskContext) {
    scope.postMessage({ error: "No 2D canvas in the worker" })

    return
  }

  joinFaces(colors, size, width, height, 4, image.data)
  joinFaces(ids, size, width, height, 1, idMap)
  joinFaces(masks, size, width, height, 1, maskMap)

  for (let i = 0; i < maskMap.length; i++) {
    maskImage.data.set([maskMap[i], maskMap[i], maskMap[i], 255], i * 4)
  }

  context.putImageData(image, 0, 0)
  maskContext.putImageData(maskImage, 0, 0)
  void Promise.all([canvas.convertToBlob({ type: "image/png" }), maskCanvas.convertToBlob({ type: "image/png" })]).then(
    ([guide, maskPng]) => scope.postMessage({ guide, masks: maskPng, boxes: panoramaBoxes(idMap, width, height, items, minPixels) }),
    (error: unknown) => scope.postMessage({ error: String(error) })
  )
}

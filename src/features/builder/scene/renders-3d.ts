import * as THREE from "three"
import { BUILDER, PANORAMA } from "@/lib/constants"
import { type OutlinePoint, type Plan, type PlanItem, type PlanShot } from "../types"
import { prepareProductTextures } from "./product-texture"
import { CUBE_FACES } from "./panorama"
import { type PanoramaCapture, type PanoramaJob } from "./panorama.worker"
import { WHOLE_PICTURE, cubeCamera, eyeHeight } from "./camera-3d"
import { blockingItem, drawIds } from "./masks-3d"
import { nextFrame } from "./picture-3d"
import { PlanScene } from "./scene-3d"

/**
 * The room's 3D view at the guide's size, as a PNG for the image model.
 * @param plan - The room.
 * @param sketch - Whether to draw it as a flat layout sketch (see `flatten`), for a Realistic photo.
 * @param direct - Whether to capture at export resolution with the interactive view’s lighting.
 * @param detailed - Use presentation lighting at guide resolution for an Automatic photo.
 * @returns The PNG.
 * @throws Error when WebGL is missing or the picture can't be made.
 */
export async function renderGuide(plan: Plan, sketch = false, direct = false, detailed = direct): Promise<Blob> {
  if (detailed) {
    await prepareProductTextures(plan.items)
  }

  const { width, height } = direct ? BUILDER.render : BUILDER.guide
  const canvas = document.createElement("canvas")
  const view = new PlanScene(canvas)

  try {
    view.render(plan, width, height, 1, 0, WHOLE_PICTURE, sketch, detailed)

    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/png"))
  } finally {
    view.dispose(true)
  }
}

/**
 * The room's 360° view from one spot, for the image model: an equirectangular PNG (its middle facing the back wall, its
 * ends meeting behind), with each object's box in it. It is drawn as the six faces of a cube camera at eye height,
 * every wall included, joined into one picture; the boxes come from the same faces drawn in flat object colors, and the
 * object masks (by which the API brings the photo's colors back to the room as planned, as for a photo) from them drawn
 * with a picture's art, screen or mirror left out. The joining runs in a worker, so the page keeps responding.
 * @param plan - The room.
 * @param spot - Where the camera stands, in cm on the plan.
 * @param sketch - Whether to draw it as a flat layout sketch (see `flatten`), for a Realistic photo.
 * @param includeLayout - Whether to make masks and object boxes for the AI photo path.
 * @param detailed - Whether to apply the shared presentation lighting once for all cube faces.
 * @returns The image and, when requested, its masks and layout.
 * @throws Error when WebGL is missing or the picture can't be made.
 */
export async function renderPanorama(plan: Plan, spot: OutlinePoint, sketch = false, includeLayout = true, detailed = false): Promise<PanoramaCapture> {
  if (!includeLayout) {
    await prepareProductTextures(plan.items)
  }

  const { width, height, faceSize } = PANORAMA
  const at = new THREE.Vector3(spot.x / 100, eyeHeight(plan), spot.y / 100)
  const canvas = document.createElement("canvas")
  const view = new PlanScene(canvas)
  const ids: Uint8Array[] = []
  const masks: Uint8Array[] = []
  let colors: Uint8ClampedArray[]

  try {
    colors = await view.renderFaces(plan, at, faceSize, sketch, undefined, detailed)
  } finally {
    view.dispose(true)
  }

  if (includeLayout) {
    // One face at a time, with a frame between, so the page keeps responding.
    for (const { forward, up } of CUBE_FACES) {
      ids.push(...drawIds(plan, [cubeCamera(at, forward, up)], faceSize, faceSize, true))
      masks.push(...drawIds(plan, [cubeCamera(at, forward, up)], faceSize, faceSize, true, true))
      await nextFrame()
    }
  }

  const layout = includeLayout ? { ids, masks, items: plan.items.length, minPixels: PANORAMA.minBoxPixels } : undefined
  const job: PanoramaJob = { colors, size: faceSize, width, height, layout }
  // Started only once the faces are drawn, so a failed drawing leaves no worker behind.
  const worker = new Worker(new URL("./panorama.worker.ts", import.meta.url), { type: "module" })

  try {
    return await new Promise<PanoramaCapture>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<PanoramaCapture | { error: string }>) => {
        if ("error" in event.data) {
          reject(new Error(event.data.error))

          return
        }

        resolve(event.data)
      }
      worker.onerror = (event) => reject(new Error(event.message))
      worker.postMessage(job, [...colors.map((face) => face.buffer), ...ids.map((face) => face.buffer), ...masks.map((face) => face.buffer)])
    })
  } finally {
    worker.terminate()
  }
}

/**
 * The room's views from one spot for an Automatic 360° photo: a flat layout sketch along each level face of a cube
 * camera, taller and a little wider than the face, as PNGs in `CUBE_FACES` order. The API makes each into an ordinary
 * photo and joins them, since the image model can't draw a 360° picture itself (it draws one wide photo, which the
 * viewer bends).
 * @param plan - The room, with its temporary furniture.
 * @param spot - Where the camera stands, in cm on the plan.
 * @returns The PNGs.
 * @throws Error when WebGL is missing or a picture can't be made.
 */
export async function renderPanoramaFaces(plan: Plan, spot: OutlinePoint): Promise<Blob[]> {
  const { photoFaces, photoFaceWidth: width, photoFaceHeight: height, photoFaceFov: fov } = PANORAMA
  const at = new THREE.Vector3(spot.x / 100, eyeHeight(plan), spot.y / 100)
  const canvas = document.createElement("canvas")
  const view = new PlanScene(canvas)
  const copy = document.createElement("canvas")
  const context = copy.getContext("2d")
  let faces: Uint8ClampedArray[]

  if (!context) {
    throw new Error("No 2D canvas")
  }

  try {
    faces = await view.renderFaces(plan, at, width, true, { faces: photoFaces, height, fov })
  } finally {
    view.dispose(true)
  }

  copy.width = width
  copy.height = height

  return Promise.all(faces.map((face) => {
    context.putImageData(new ImageData(new Uint8ClampedArray(face), width, height), 0, 0)

    return new Promise<Blob>((resolve, reject) => copy.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/png"))
  }))
}

/**
 * Small pictures of several views of the room, drawn by one renderer one at a time (so the page stays responsive),
 * each with whatever blocks it (see `blockingItem`), for choosing which views to make photos of.
 * @param plan - The room.
 * @param shots - The views: the wall each looks at and where its camera stands.
 * @param width - Each picture's width, in pixels (its height is the guide's 4:3).
 * @param onPicture - Takes each picture as it is drawn: its view, a JPEG data URL and the object blocking it, if any.
 * @param stopped - Whether to stop drawing (the pictures are no longer wanted).
 * @throws Error when the browser has no WebGL.
 */
export async function drawViewPictures(
  plan: Plan,
  shots: PlanShot[],
  width: number,
  onPicture: (picture: { shot: PlanShot; url: string; blocking: PlanItem | null }) => void,
  stopped: () => boolean
) {
  const height = Math.round((width * BUILDER.guide.height) / BUILDER.guide.width)
  const canvas = document.createElement("canvas")
  const view = new PlanScene(canvas)

  try {
    for (const shot of shots) {
      // Lets the page paint between pictures (a timer rather than a frame, which a hidden tab never gets).
      await new Promise((resolve) => setTimeout(resolve, 0))

      if (stopped()) {
        return
      }

      const seen = { ...plan, ...shot }

      view.render(seen, width, height, 1)
      onPicture({ shot, url: canvas.toDataURL("image/jpeg", 0.85), blocking: blockingItem(seen) })
    }
  } finally {
    view.dispose(true)
  }
}

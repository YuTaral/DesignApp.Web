import * as THREE from "three"
import { BUILDER, PRODUCTS } from "@/lib/constants"
import { type ItemBox, type Plan, type PlanItem } from "../types"
import { camera } from "./camera-3d"
import { MASK_ID, dispose, release } from "./room-shell-3d"
import { buildScene } from "./scene-3d"

/**
 * The object that blocks the camera's view, if any: one filling more than `BUILDER.scene.blockedShare` of the guide,
 * as something standing where the camera stands does (a cabinet in the corner it is taken from).
 * @param plan - The room.
 * @returns The object, or null when the view is open.
 * @throws Error when the browser has no WebGL.
 */
export function blockingItem(plan: Plan): PlanItem | null {
  const [width, height] = [Math.round(BUILDER.guide.width / BUILDER.scene.blockedScale), Math.round(BUILDER.guide.height / BUILDER.scene.blockedScale)]
  const { ids } = renderMasks(plan, width, height)
  const counts = new Map<number, number>()

  for (const id of ids) {
    if (id > 0 && id < MASK_ID.floor) {
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }

  const [id, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]

  return count > ids.length * BUILDER.scene.blockedShare ? (plan.items[id - 1] ?? null) : null
}

/**
 * Where each object is in the guide (the 3D view sent for a photo), as a box in shares of the picture. Which objects
 * the camera sees comes from the object mask render (those it doesn't see, or barely, are left out); each box is then
 * the object's whole outline in the view, from its 3D shape, kept inside the picture. A box of only the part that shows
 * made the image model draw a chair half hidden behind a table, or a rail seen side-on, at the wrong size: it fills the
 * box with the whole object, so a box of its visible part shrank it and the next view, seeing all of it, drew it bigger.
 * @param plan - The room.
 * @param useVisibleBounds - Select objects whose rendered silhouette is the alignment target.
 * @throws Error when the browser has no WebGL.
 */
export function objectBoxes(plan: Plan, useVisibleBounds?: (item: PlanItem) => boolean): ItemBox[] {
  const { width, height } = BUILDER.guide
  const { ids, camera: view } = renderMasks(plan, width, height)
  const whole = outlines(plan, view)
  const boxes = new Map<number, { count: number; left: number; top: number; right: number; bottom: number }>()

  for (let p = 0; p < ids.length; p++) {
    const id = ids[p]

    if (id === 0 || id >= MASK_ID.floor) {
      continue
    }

    const [x, y] = [p % width, Math.floor(p / width)]
    const box = boxes.get(id - 1) ?? { count: 0, left: x, top: y, right: x, bottom: y }

    box.count++
    box.left = Math.min(box.left, x)
    box.top = Math.min(box.top, y)
    box.right = Math.max(box.right, x)
    box.bottom = Math.max(box.bottom, y)
    boxes.set(id - 1, box)
  }

  return [...boxes.entries()]
    .filter(([, box]) => box.count >= ids.length * BUILDER.minBoxShare)
    .sort(([a], [b]) => a - b)
    .map(([item, box]) => {
      const seen = { left: box.left / width, top: box.top / height, right: (box.right + 1) / width, bottom: (box.bottom + 1) / height }
      const all = whole.get(item)

      // The whole outline, taking in the part that shows (it always should); the part that shows when it can't be had.
      if (!all || useVisibleBounds?.(plan.items[item])) {
        return { item, ...seen }
      }

      const full = { item, left: Math.min(all.left, seen.left), top: Math.min(all.top, seen.top), right: Math.max(all.right, seen.right), bottom: Math.max(all.bottom, seen.bottom) }

      return mostlyObscured(full, seen, ids, width, height) ? { ...full, occluded: true } : full
    })
}

/**
 * Identifies an outline largely blocked by other furniture using the depth-tested ID render.
 * A thin or open object alone has few own pixels, so require a loss of visible bounds and a foreground object.
 */
function mostlyObscured(box: ItemBox, seen: Omit<ItemBox, "item">, ids: Uint8Array, width: number, height: number) {
  const fullArea = (box.right - box.left) * (box.bottom - box.top)
  const visibleArea = (seen.right - seen.left) * (seen.bottom - seen.top)

  if (visibleArea > fullArea * BUILDER.occlusion.maxVisibleBoundsShare) {
    return false
  }

  const [left, right] = [Math.floor(box.left * width), Math.ceil(box.right * width)]
  const [top, bottom] = [Math.floor(box.top * height), Math.ceil(box.bottom * height)]
  const minimum = (right - left) * (bottom - top) * BUILDER.occlusion.minForegroundShare
  const own = box.item + 1
  let foreground = 0

  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const id = ids[y * width + x]

      if (id > 0 && id < MASK_ID.floor && id !== own) {
        foreground++
      }
    }
  }

  return foreground >= minimum
}

/**
 * Each object's whole outline in a view, in shares of the picture and kept inside it: the corners of its 3D bounds
 * seen by the camera. An object reaching behind the camera has none (its corners there can't be placed in the picture).
 * @param plan - The room, seen from the view.
 * @param view - The view's camera.
 * @returns The outlines by the object's index in `plan.items`.
 */
function outlines(plan: Plan, view: THREE.Camera) {
  const scene = buildScene(plan, 1)
  const found = new Map<number, { left: number; top: number; right: number; bottom: number }>()
  const clamp = (share: number) => Math.min(1, Math.max(0, share))

  view.updateMatrixWorld()

  for (const child of scene.children) {
    const item = child.userData.item as number | undefined

    if (item === undefined) {
      continue
    }

    const bounds = new THREE.Box3().setFromObject(child)
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(
      (n) => new THREE.Vector3(n & 1 ? bounds.max.x : bounds.min.x, n & 2 ? bounds.max.y : bounds.min.y, n & 4 ? bounds.max.z : bounds.min.z)
    )

    // A corner at or behind the camera would land on the wrong side of the picture.
    if (bounds.isEmpty() || corners.some((corner) => corner.clone().applyMatrix4(view.matrixWorldInverse).z > -0.05)) {
      continue
    }

    const points = corners.map((corner) => corner.project(view))
    const xs = points.map((p) => (p.x + 1) / 2)
    const ys = points.map((p) => (1 - p.y) / 2)

    found.set(item, { left: clamp(Math.min(...xs)), top: clamp(Math.min(...ys)), right: clamp(Math.max(...xs)), bottom: clamp(Math.max(...ys)) })
  }

  dispose(scene)

  return found
}

/**
 * The room as the photo's camera sees it, with every object in its own flat color and no light or shadow: for each
 * pixel, which object is there. It is the exact outline each object should have in the generated photo.
 * @param plan - The room.
 * @param width - The picture's width, in pixels.
 * @param height - The picture's height, in pixels.
 * @param framesOnly - Whether a picture is only its frame (its art, screen or mirror is 0), for correcting colors:
 *   the plan's color is the frame's, and the photo fills the rest.
 * @returns For each pixel, row by row from the top, 1 + the object's index, a `MASK_ID` surface, or 0; and the camera
 *   it was seen with (three.js metres: x across the plan, y up, z down the plan).
 * @throws Error when the browser has no WebGL.
 */
export function renderMasks(plan: Plan, width: number, height: number, framesOnly = false) {
  const view = camera(plan, width, height)
  const [ids] = drawIds(plan, [view], width, height, false, framesOnly)

  return { ids, camera: view }
}

/**
 * The object masks sent with a photo's 3D view, by which the API brings the photo's colors back to the room as
 * planned: `renderMasks` at the 3D view's size, as a PNG whose red channel is each pixel's id (the API's
 * `Builder.MaskIds` must match `MASK_ID`).
 * @param plan - The room, seen from the photo's view.
 * @returns The PNG.
 * @throws Error when the browser has no WebGL or the picture can't be made.
 */
export async function renderMaskPng(plan: Plan): Promise<Blob> {
  const { width, height } = BUILDER.guide
  const { ids } = renderMasks(plan, width, height, true)
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")!
  const image = context.createImageData(width, height)

  canvas.width = width
  canvas.height = height

  for (let i = 0; i < ids.length; i++) {
    image.data.set([ids[i], ids[i], ids[i], 255], i * 4)
  }

  context.putImageData(image, 0, 0)

  return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No masks"))), "image/png"))
}

/**
 * The room with every object in its own flat color and no light or shadow, seen by each camera: for each pixel, which
 * object is there.
 * @param plan - The room.
 * @param cameras - The cameras.
 * @param width - Each picture's width, in pixels.
 * @param height - Each picture's height, in pixels.
 * @param allWalls - Whether the wall behind the plan's own camera is drawn too.
 * @param framesOnly - Whether a picture's art, screen or mirror is 0, leaving only its frame.
 * @returns For each camera, row by row from the top, 1 + the object's index, a `MASK_ID` surface, or 0.
 * @throws Error when the browser has no WebGL.
 */
export function drawIds(plan: Plan, cameras: THREE.Camera[], width: number, height: number, allWalls: boolean, framesOnly = false) {
  const renderer = new THREE.WebGLRenderer({ antialias: false })
  const scene = buildScene(plan, 1, allWalls)
  const target = new THREE.WebGLRenderTarget(width, height)
  const rgba = new Uint8Array(width * height * 4)
  const flat = new Map<number, THREE.MeshBasicMaterial>()
  /** The flat material of an id, whose red channel is the id exactly. */
  const look = (id: number, cutoutMask?: THREE.Texture) => {
    if (!flat.has(id)) {
      flat.set(id, new THREE.MeshBasicMaterial({
        color: new THREE.Color().setRGB(id / 255, 0, 0, THREE.LinearSRGBColorSpace),
        side: THREE.DoubleSide,
        alphaMap: cutoutMask ?? null,
        alphaTest: cutoutMask ? PRODUCTS.cutout.alphaTest : 0,
      }))
    }

    return flat.get(id)!
  }

  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  scene.background = new THREE.Color(0, 0, 0)
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return
    }

    let owner: THREE.Object3D | null = object

    while (owner && owner.userData.item === undefined && owner.userData.surface === undefined) {
      owner = owner.parent
    }

    const owned = owner?.userData.item !== undefined ? owner.userData.item + 1 : (owner?.userData.surface ?? 0)
    const id = framesOnly && object.userData.content ? 0 : owned

    for (const m of [object.material].flat() as THREE.MeshStandardMaterial[]) {
      release(m)
    }

    // The soft shading belongs to no object or surface.
    object.visible = !object.userData.shading

    object.material = look(id, object.userData.cutoutMask as THREE.Texture | undefined)
  })
  renderer.setRenderTarget(target)
  const pictures = cameras.map((view) => {
    const ids = new Uint8Array(width * height)

    renderer.render(scene, view)
    renderer.readRenderTargetPixels(target, 0, 0, width, height, rgba)

    // WebGL reads rows from the bottom.
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        ids[y * width + x] = rgba[((height - 1 - y) * width + x) * 4]
      }
    }

    return ids
  })

  target.dispose()
  dispose(scene)

  for (const m of flat.values()) {
    m.dispose()
  }

  renderer.dispose()
  // Frees the WebGL context now rather than when it is collected: browsers allow only a few at once.
  renderer.forceContextLoss()

  return pictures
}

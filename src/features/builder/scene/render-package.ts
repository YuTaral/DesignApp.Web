import { Color, Mesh, PerspectiveCamera } from "three"
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js"
import type { OutlinePoint, Plan } from "../types"
import { eyeHeight } from "./camera-3d"
import { BUILDER, FLOOR_TYPE, ITEM_SHAPE } from "@/lib/constants"
import { isLightOn } from "../room/lights"
import { showPrints } from "./lighting-3d"
import { drawIds } from "./masks-3d"
import { MASK_ID, dispose } from "./room-shell-3d"
import { buildScene } from "./scene-3d"

/** Package the measured room, embedded materials and panorama camera together for the hosted Blender worker. */
export async function renderPackage(plan: Plan, spot: OutlinePoint): Promise<Blob> {
  const scene = buildScene(plan, 1, true)
  const camera = new PerspectiveCamera()

  try {
    camera.position.set(spot.x / 100, eyeHeight(plan), spot.y / 100)
    scene.add(camera)
    // Bake the same art as the orbit viewer before removing the print metadata.
    showPrints(scene)
    // Export only surfaces and our camera. Blender lights the enclosed scene at render time.
    scene.traverse((node) => {
      const { item, shading, surface } = node.userData
      const product = plan.items[item]

      node.userData = {}
      if (shading) node.visible = false
      if (surface === MASK_ID.wall && node instanceof Mesh && !node.material.map) node.userData.plaster = true
      if (surface === MASK_ID.floor) {
        node.userData.floor = true
        const wall = new Color(plan.wallColor)

        node.userData.wallLightness = wall.r * 0.2126 + wall.g * 0.7152 + wall.b * 0.0722
        node.userData.stone = plan.floorType === FLOOR_TYPE.Tiles || plan.floorType === FLOOR_TYPE.Stone
        node.userData.sky = BUILDER.scene.moods[plan.finish.timeOfDay].sky / BUILDER.scene.moods.Midday.sky
      }
      if (product?.shape === ITEM_SHAPE.Window) node.userData.windowPane = true
      if (product?.shape === ITEM_SHAPE.PendantLight && isLightOn(product, plan.finish.timeOfDay)) node.userData.pendant = true
      if (node.type.endsWith("Light") || (node instanceof Mesh && node.material.transparent && node.material.opacity < 0.1)) {
        node.visible = false
      }
    })
    scene.updateMatrixWorld(true)
    const glb = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 512 }) as ArrayBuffer
    const compressed = new Blob([glb]).stream().pipeThrough(new CompressionStream("gzip"))

    return new Response(compressed).blob()
  } finally {
    dispose(scene)
  }
}

/** Capture the two server cuts in a single scene. Each heading has independent visibility and cost. */
export async function detailMasks(plan: Plan, spot: OutlinePoint, yaw: number) {
  const size = 1024
  const cameras = [yaw, yaw + 180].map((heading) => {
    const camera = new PerspectiveCamera(100, 1, 0.01, 100)

    camera.position.set(spot.x / 100, eyeHeight(plan), spot.y / 100)
    camera.rotation.set(-12 * Math.PI / 180, -heading * Math.PI / 180, 0, "YXZ")
    return camera
  })
  const ids = drawIds(plan, cameras, size, size, true, true)

  return Promise.all(ids.map((pixels) => encodeMask(plan, pixels, size)))
}

/** Keep glazing, art, product references and the room shell entirely in the measured render. */
async function encodeMask(plan: Plan, ids: Uint8Array, size: number): Promise<Blob | undefined> {
  const canvas = new OffscreenCanvas(size, size)
  const context = canvas.getContext("2d")

  if (!context) return undefined

  const mask = context.createImageData(size, size)
  let visible = 0

  for (let i = 0; i < ids.length; i++) {
    const id = ids[i]
    const item = plan.items[id - 1]
    const furnish = item && !item.productId && id < MASK_ID.floor && item.shape !== ITEM_SHAPE.Window && item.shape !== ITEM_SHAPE.Archway

    if (furnish) visible++
    mask.data[i * 4] = furnish ? id : 0
    mask.data[i * 4 + 3] = 255
  }
  if (visible < ids.length * 0.01) return undefined

  context.putImageData(mask, 0, 0)
  return canvas.convertToBlob({ type: "image/png" })
}

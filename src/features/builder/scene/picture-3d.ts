import * as THREE from "three"
import { BUILDER, PRODUCTS } from "@/lib/constants"
import { type PlanItem } from "../types"
import { MASK_ID } from "./room-shell-3d"

/**
 * Whether an object stands within `BUILDER.scene.cameraClearance` of the camera (the camera would be inside or against
 * it), like the API's PlanPrompt.AtCamera.
 * @param item - The object standing on the floor.
 * @param camera - Where the camera stands, in cm on the plan.
 */
export function atCamera(item: PlanItem, camera: { x: number; y: number }) {
  const turn = (item.rotation * Math.PI) / 180
  const [dx, dy] = [camera.x - item.x, camera.y - item.y]
  const along = Math.max(Math.abs(dx * Math.cos(turn) + dy * Math.sin(turn)) - item.width / 2, 0)
  const across = Math.max(Math.abs(-dx * Math.sin(turn) + dy * Math.cos(turn)) - item.depth / 2, 0)

  return Math.hypot(along, across) < BUILDER.scene.cameraClearance
}

/**
 * Turns a built room into a flat layout sketch: every surface in its own color and pattern, unlit, with no shadows and
 * no shading strips. A Realistic photo's guide is drawn so: the image model copied a lit 3D view's rendered look, but
 * took a sketch for the layout alone and painted real materials and light (December 2026 test). The floor is its plain
 * planned color, without its pattern: seen from the side, its planks' joints read as a grid and the photos made tiles
 * of them; the prompt names the floor, and a run's later views copy it from the first. Selected construction presets
 * retain diffuse face shading so adjacent cushions, hardware and shelves stay separate in the sketch.
 * @param scene - The room, built by `buildScene`; its materials are swapped, and the old ones freed (not their textures,
 *   which the new ones keep).
 * @param floorColor - The floor's planned color (its pattern carried it).
 * @param separateProductReferences - Whether the photo request supplies uploaded product crops separately.
 */
export function flatten(scene: THREE.Scene, floorColor: string, separateProductReferences = false) {
  const sketchMaterial = (material: THREE.Material, showConstruction: boolean, productPhoto: boolean) => {
    const { color, map } = material as THREE.MeshStandardMaterial
    const options = {
      color: productPhoto ? new THREE.Color(material.userData.guideColor as string) : (color?.clone() ?? new THREE.Color(BUILDER.scene.sketchBlank)),
      // The uploaded crop goes to the model as a separate appearance reference. Here it supplies only the silhouette.
      map: productPhoto ? null : map ?? null,
      alphaMap: productPhoto ? map?.userData.cutoutMask ?? null : null,
      alphaTest: productPhoto ? PRODUCTS.cutout.alphaTest : material.alphaTest,
      vertexColors: material.vertexColors,
      side: material.side,
      transparent: material.transparent,
      opacity: material.opacity,
      depthWrite: material.depthWrite,
    }
    const sketch = showConstruction
      ? new THREE.MeshLambertMaterial({ ...options, emissive: options.color, emissiveIntensity: material.vertexColors ? 0 : 0.13 })
      : new THREE.MeshBasicMaterial(options)

    material.dispose()

    return sketch
  }

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return
    }

    if (object.userData.shading) {
      object.visible = false

      return
    }

    const swap = (material: THREE.Material) => sketchMaterial(material, object.userData.showConstruction === true, separateProductReferences && object.userData.productPhoto === true)

    object.material = Array.isArray(object.material) ? object.material.map(swap) : swap(object.material)

    if (object.userData.surface === MASK_ID.floor) {
      Object.assign(object.material as THREE.MeshBasicMaterial, { map: null, color: new THREE.Color(floorColor) })
    }

    object.castShadow = false
    object.receiveShadow = false
  })
}

/** Waits for the browser's next frame, so a long drawing lets the page respond between its parts. */
export function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
}

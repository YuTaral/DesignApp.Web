import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { BUILDER } from "@/lib/constants"
import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { catalogDesign } from "../catalog/catalog-designs"
import { shade } from "../scene/floor-texture"

/** A product's width, depth and height in metres. */
export type Size = { w: number; d: number; h: number }

/** A wall product's size, with the height of its lower edge. */
export type WallSize = Size & { bottom: number }

/** A box with rounded edges. */
export function rounded(block: Block, w: number, h: number, d: number, x: number, y: number, z: number, radius: number, look: THREE.Material) {
  return block(w, h, d, x, y, z, look, new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2, h / 2, d / 2)))
}

/** A round bar from one point to another. */
export function rod(block: Block, from: [number, number, number], to: [number, number, number], radius: number, look: THREE.Material) {
  const start = new THREE.Vector3(...from)
  const axis = new THREE.Vector3(...to).sub(start)
  const middle = start.addScaledVector(axis, 0.5)
  const bar = block(1, 1, 1, middle.x, middle.y, middle.z, look, new THREE.CylinderGeometry(radius, radius, axis.length(), 12))

  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())

  return bar
}

/** An upright cylinder or cone, stretched to an ellipse when its sides differ. */
export function disk(block: Block, w: number, h: number, d: number, x: number, y: number, z: number, look: THREE.Material, taper = 1) {
  const mesh = block(1, 1, 1, x, y, z, look, new THREE.CylinderGeometry(0.5, 0.5 * taper, 1, 36))

  mesh.scale.set(w, h, d)

  return mesh
}

/** Runs a drawing at each of the four corners, given as which side (left or right) and which end (back or front). */
export function atCorners(draw: (side: number, end: number) => void) {
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      draw(side, end)
    }
  }
}

/** A round knob or disc standing out from a front face. */
export function knob(block: Block, size: number, x: number, y: number, z: number, look: THREE.Material) {
  disk(block, size, size * 0.7, size, x, y, z + size * 0.35, look).rotation.x = Math.PI / 2
}

/** Runs a drawing at evenly spaced places across a width. */
export function across(w: number, count: number, draw: (x: number, n: number) => void) {
  for (let n = 0; n < count; n++) {
    draw(-w / 2 + (w * (n + 0.5)) / count, n)
  }
}

/** The shaded, black, white, wooden, metal and mirror finishes a construction adds to a product of a color. */
export function trimLooks(color: string) {
  return {
    dark: new THREE.MeshStandardMaterial({ color: shade(color, 0.6), roughness: 0.78 }),
    black: new THREE.MeshStandardMaterial({ color: "#262829", metalness: 0.45, roughness: 0.4 }),
    white: new THREE.MeshStandardMaterial({ color: BUILDER.scene.fittings.bowl, roughness: 0.25 }),
    wood: new THREE.MeshStandardMaterial({ color: "#C49A6C", roughness: 0.8 }),
    metal: new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, metalness: 0.7, roughness: 0.3 }),
    mirror: new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, emissive: BUILDER.scene.glass, emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.6 }),
  }
}

/** Draws a product's chosen construction when its family is one of the given ones, and says whether it did. */
export function drawPreset(item: Pick<PlanItem, "label" | "style">, models: Partial<Record<string, (index: number) => void>>) {
  const design = catalogDesign(item.label, item.style)
  const model = design ? models[design.family] : undefined

  if (!design || !model) {
    return false
  }

  model(design.index)

  return true
}

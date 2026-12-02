import * as THREE from "three"

import { BUILDER } from "@/lib/constants"
import type { Block } from "./cabinet-3d"
import { seeded, shade } from "./floor-texture"

/**
 * A potted plant with real leaves, in its size: a tapered pot with soil, then either long leaves arching out of the pot
 * (a plant shorter than `BUILDER.scene.plant.treeFrom`) or a trunk with a loose crown of smaller leaves (a taller one,
 * such as a fiddle-leaf fig or an olive tree). The leaves are in its color in a few shades, laid out the same every time
 * for the same seed. Drawn as leaves rather than balls, so the photo shows a leafy plant rather than a topiary or a cactus.
 * @param block - Adds a part to the plant's model.
 * @param size - Its width, height and depth (metres).
 * @param color - Its leaves' color.
 * @param seed - Picks its leaves' layout.
 */
export function plantModel(block: Block, size: { width: number; height: number; depth: number }, color: string, seed: number) {
  const P = BUILDER.scene.plant
  const { width, height, depth } = size
  const pot = Math.min(P.pot, height * 0.28)
  const foliage = height - pot
  const random = seeded(seed)
  const leaf = leafShape()
  const looks = P.shades.map((factor) => new THREE.MeshStandardMaterial({ color: shade(color, factor), roughness: 0.6, side: THREE.DoubleSide }))
  const potLook = new THREE.MeshStandardMaterial({ color: BUILDER.scene.pot, roughness: 0.8 })
  const add = (x: number, y: number, z: number, length: number, tilt: number, turn: number) => {
    const blade = block(1, 1, 1, x, y, z, looks[Math.floor(random() * looks.length)], leaf)

    blade.rotation.set(tilt, turn, (random() - 0.5) * P.roll, "YXZ")
    blade.scale.set(length * P.leafWidth, length, 1)
  }

  block(1, 1, 1, 0, pot / 2, 0, potLook, new THREE.CylinderGeometry(0.5, 0.4, 1, 32)).scale.set(width * 0.55, pot, depth * 0.55)
  block(1, 1, 1, 0, pot - 0.01, 0, new THREE.MeshStandardMaterial({ color: P.soil, roughness: 1 }), new THREE.CylinderGeometry(0.47, 0.47, 1, 32)).scale.set(width * 0.55, 0.02, depth * 0.55)

  if (height < P.treeFrom) {
    // Long leaves arching out of the pot all round, the outer ones lower.
    for (let i = 0; i < P.leaves; i++) {
      const tilt = P.tilt[0] + random() * (P.tilt[1] - P.tilt[0])
      const reach = Math.min(width, depth) / 2 / Math.max(Math.sin(tilt), 0.2)
      const length = Math.min(foliage * (0.55 + random() * 0.45), reach)

      add(0, pot, 0, length, tilt, i * P.golden + random() * 0.3)
    }

    return
  }

  // A trunk up into a loose crown of smaller leaves, each pointing out from the crown's middle.
  const crown = { y: pot + foliage * 0.62, x: (width / 2) * 0.9, up: foliage * 0.38, z: (depth / 2) * 0.9 }

  block(1, 1, 1, 0, pot + (crown.y - pot) / 2, 0, new THREE.MeshStandardMaterial({ color: P.trunk, roughness: 0.9 }), new THREE.CylinderGeometry(0.5, 0.5, 1, 12)).scale.set(P.trunkWidth, crown.y - pot, P.trunkWidth)

  for (let i = 0; i < P.crownLeaves; i++) {
    const direction = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
    const depthIn = 0.55 + random() * 0.45
    const length = Math.min(width, foliage) * (P.crownLeaf[0] + random() * (P.crownLeaf[1] - P.crownLeaf[0]))

    add(direction.x * crown.x * depthIn, crown.y + direction.y * crown.up * depthIn, direction.z * crown.z * depthIn, length,
      Math.acos(THREE.MathUtils.clamp(direction.y, -1, 1)), Math.atan2(direction.x, direction.z))
  }
}

/** A leaf's outline, one unit long and pointing up from its base at the origin, with a pointed tip. */
function leafShape() {
  const outline = new THREE.Shape()

  outline.moveTo(0, 0)
  outline.quadraticCurveTo(0.5, 0.35, 0, 1)
  outline.quadraticCurveTo(-0.5, 0.35, 0, 0)

  return new THREE.ShapeGeometry(outline, 8)
}

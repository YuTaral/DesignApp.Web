import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import type { Block } from "./cabinet-3d"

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

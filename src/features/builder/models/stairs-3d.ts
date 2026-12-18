import * as THREE from "three"

import { stairLayout, stairPalette } from "../room/stairs"
import { surface } from "../scene/look-3d"
import { type PieceKit } from "./piece-kit"

/** How thick a tread is, in metres, and how far it overhangs the step below. */
const TREAD = 0.045
const NOSING = 0.02
/** How thick the stringer (the arch) along a step's sides is, in metres. */
const STRINGER = 0.04
/** The handrail's height above the steps and its bar's and posts' radii, in metres. */
const RAIL = { height: 0.9, bar: 0.02, post: 0.012 }

/**
 * A staircase: treads over solid steps in a darker tone, and a handrail on the open sides, from the layout of its form
 * (straight, an L or a U turn, or a spiral). The bottom step is at the front, the top at the back; the top step is as high
 * as the staircase, level with the floor above.
 * @param kit - The piece's kit.
 */
export function stairsPiece(kit: PieceKit) {
  const { item, block, h } = kit
  const layout = stairLayout(item.form, item.width, item.depth, h * 100)
  const palette = stairPalette(item)
  // The structure (arch, post, handrail), the tread and the riser each have their own color; the material and sheen are the object's.
  const metal = surface(palette.structure, item.material, item.sheen)
  const paint = surface(palette.step, item.material, item.sheen)
  const darker = surface(palette.riser, item.material, item.sheen)

  for (const tread of layout.treads) {
    const [x, z, tw, td, top] = [tread.x / 100, tread.y / 100, tread.width / 100, tread.depth / 100, tread.top / 100]

    // The step's mass below the tread, then the tread over it, reaching a little past the step below.
    block(tw, top - TREAD, td, x, (top - TREAD) / 2, z, darker)
    // The arch: a stringer along each open side of the step, in the structure's color.
    for (const side of [-1, 1]) {
      block(STRINGER, top - 0.004, td, x + side * (tw / 2 - STRINGER / 2), (top - 0.004) / 2, z, metal)
    }
    block(tw + 0.012, TREAD, td + NOSING, x, top - TREAD / 2, z + NOSING / 2, paint)
  }

  for (const wedge of layout.wedges) {
    const radius = layout.radius / 100
    const top = wedge.top / 100
    const shape = new THREE.Shape()

    shape.moveTo(0, 0)
    shape.absarc(0, 0, radius, wedge.from, wedge.to, false)
    shape.lineTo(0, 0)

    const slab = new THREE.ExtrudeGeometry(shape, { depth: TREAD, bevelEnabled: false })
    const mass = new THREE.ExtrudeGeometry(shape, { depth: layout.rise / 100 - TREAD, bevelEnabled: false })

    slab.rotateX(Math.PI / 2)
    mass.rotateX(Math.PI / 2)
    block(1, 1, 1, 0, top, 0, paint, slab)
    // The riser: the step's mass under the tread, down to the step below.
    block(1, 1, 1, 0, top - TREAD, 0, darker, mass)
  }

  if (layout.wedges.length > 0) {
    const radius = layout.radius / 100
    const post = block(1, 1, 1, 0, h / 2, 0, darker, new THREE.CylinderGeometry(0.06, 0.06, h, 20))

    post.castShadow = true

    // Balusters round the outer edge, and the rail on top of them, climbing with the steps.
    const points: THREE.Vector3[] = []

    for (const wedge of layout.wedges) {
      const middle = (wedge.from + wedge.to) / 2
      const x = Math.cos(middle) * (radius - 0.03)
      const z = Math.sin(middle) * (radius - 0.03)
      const top = wedge.top / 100

      block(1, 1, 1, x, top + RAIL.height / 2, z, metal, new THREE.CylinderGeometry(RAIL.post, RAIL.post, RAIL.height, 8))
      points.push(new THREE.Vector3(x, top + RAIL.height, z))
    }

    block(1, 1, 1, 0, 0, 0, metal, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 96, RAIL.bar, 8))

    return
  }

  for (const rail of layout.rails) {
    const from = new THREE.Vector3(rail.from.x / 100, rail.from.top / 100 + RAIL.height, rail.from.y / 100)
    const to = new THREE.Vector3(rail.to.x / 100, rail.to.top / 100 + RAIL.height, rail.to.y / 100)
    const axis = to.clone().sub(from)
    const middle = from.clone().lerp(to, 0.5)
    const bar = block(1, 1, 1, middle.x, middle.y, middle.z, metal, new THREE.CylinderGeometry(RAIL.bar, RAIL.bar, axis.length(), 10))

    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())

    // A post at each step it passes, down to that step.
    const posts = Math.max(1, Math.round(axis.length() / 0.4))

    for (let i = 0; i <= posts; i++) {
      const at = from.clone().lerp(to, i / posts)

      block(1, 1, 1, at.x, at.y - RAIL.height / 2, at.z, metal, new THREE.CylinderGeometry(RAIL.post, RAIL.post, RAIL.height, 8))
    }
  }
}

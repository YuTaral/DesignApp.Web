import * as THREE from "three"

import { surface } from "../scene/look-3d"
import type { PieceKit } from "./piece-kit"

/** A stuffed square with pinched corners and a shallow crease where the fabric meets the seam. */
export function pillowShape(width: number, height: number, depth: number) {
  const shape = new THREE.SphereGeometry(1, 28, 18)
  const p = shape.getAttribute("position")
  const round = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.53)

  for (let i = 0; i < p.count; i++) {
    const x = round(p.getX(i))
    const y = round(p.getY(i))
    const z = round(p.getZ(i))
    const crease = 1 - 0.1 * Math.pow(Math.cos(x * 12 + y * 4), 8) * y ** 4

    p.setXYZ(i, x * width * 0.5, y * height * 0.5, z * depth * 0.5 * crease * (1 - 0.3 * x * x * y * y))
  }

  shape.computeVertexNormals()

  return shape
}

/** A folded textile that rolls over the seat or mattress edge. Heights are relative to the upholstered top. */
export function throwShape(width: number, reach: number, drop: number) {
  const cols = 24
  const rows = 16
  const shape = new THREE.PlaneGeometry(1, 1, cols, rows)
  const p = shape.getAttribute("position")
  const radius = Math.min(0.055, reach / 4, drop / 3)

  for (let i = 0; i < p.count; i++) {
    const u = i % (cols + 1) / cols
    const v = Math.floor(i / (cols + 1)) / rows
    const wave = 0.007 * Math.sin(24 * u + v) + 0.004 * Math.cos(42 * u - v)
    const angle = THREE.MathUtils.clamp((v - 0.5) * 4, 0, 1) * Math.PI / 2
    const y = (radius + wave) * Math.cos(angle) - radius + 0.017 - Math.max(0, v - 0.75) * 4 * (drop - radius)
    const z = (radius + wave) * Math.sin(angle) - radius + 0.015 - Math.max(0, 0.5 - v) * 2 * (reach - radius)

    p.setXYZ(i, (u - 0.5) * width, y, z)
  }

  shape.computeVertexNormals()

  return shape
}

/** Layer the selected textiles on the actual seat or bed, avoiding the arms and the adjoining chaise. */
export function dressUpholstery(kit: PieceKit, top: number, inset: number, bed = false) {
  const { item, w, d, h, block } = kit
  const names = item.decorations ?? []
  const space = w - 2 * inset
  const size = Math.min(0.43, space * 0.43, d * 0.48, (h - top) * 1.08)
  const pair = space > 0.95
  const tones = ["#B98556", "#576C69"]

  if (space < 0.28 || d < 0.35 || top < 0.12) {
    return
  }

  if (size > 0.16 && names.some((n) => /^(decorative |throw )?(cushions?|pillows?)$/i.test(n))) {
    for (let i = 0; i < (pair ? 2 : 1); i++) {
      const x = pair ? (i ? 1 : -1) * (space / 2 - size * 0.64) : 0
      const z = -d / 2 + (bed ? Math.min(0.59, d * 0.31) : Math.min(0.37, d * 0.41))
      const pillow = block(1, 1, 1, x, top + size * 0.47, z, surface(tones[i], "linen", null), pillowShape(size, size, size * 0.44))

      pillow.rotation.set(-0.31, i ? -0.15 : 0.15, i ? -0.15 : 0.11)
    }
  }

  if (names.some((n) => /^(throw|throw blanket|blanket|knitted throw)$/i.test(n))) {
    const textile = surface(bed ? "#B7A58E" : "#AFA497", "chunky knit", null)
    const width = bed ? w * 0.94 : Math.min(0.52, space * 0.43)
    const reach = Math.min(0.5, d * (bed ? 0.26 : 0.45))

    textile.side = THREE.DoubleSide
    block(1, 1, 1, bed ? 0 : -space * 0.24, top, d / 2, textile, throwShape(width, reach, Math.min(0.29, top * 0.65)))
  }
}

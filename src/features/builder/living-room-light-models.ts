import * as THREE from "three"

import { BUILDER, ITEM_SHAPE } from "@/lib/constants"
import type { PlanItem } from "./api"
import type { Block } from "./cabinet-3d"
import { spotGrid, trackHeads } from "./lights"
import { catalogDesign } from "./catalog-designs"

type ShadeSize = { width: number; height: number; depth: number; x: number; y: number; z: number }

/** Draws the selected shade geometry and its diffuser or exposed bulb. */
export function shadePreset(block: Block, { width, height, depth, x, y, z }: ShadeSize, index: number, paint: THREE.Material, glow: THREE.Material) {
  const scale = (geometry: THREE.BufferGeometry, look: THREE.Material) => {
    const mesh = block(1, 1, 1, x, y, z, look, geometry)

    mesh.scale.set(width, height, depth)
    return mesh
  }
  const shade = paint.clone()

  shade.side = THREE.DoubleSide
  if (index === 2) {
    scale(new THREE.SphereGeometry(0.5, 28, 20), glow)
    block(width * 0.32, height * 0.15, depth * 0.32, x, y + height * 0.47, z, paint)
    return
  }

  if (index === 4) {
    for (const end of [-1, 1]) {
      const ring = block(1, 1, 1, x, y + end * height * 0.44, z, shade, new THREE.TorusGeometry(0.5, 0.017, 8, 32))

      ring.rotation.x = Math.PI / 2
      ring.scale.set(width, depth, height)
    }

    for (let rod = 0; rod < 10; rod++) {
      const turn = rod * Math.PI / 5

      block(width * 0.022, height * 0.90, depth * 0.022, x + Math.cos(turn) * width * 0.49, y, z + Math.sin(turn) * depth * 0.49, shade)
    }
    const bulb = scale(new THREE.SphereGeometry(0.25, 16, 12), glow)
    bulb.scale.multiplyScalar(0.83)
    return
  }

  const tapered = index === 1 ? 0.26 : index === 3 ? 0.39 : 0.5
  scale(new THREE.CylinderGeometry(tapered, 0.5, 1, 48, 1, true), shade)

  if (index === 3) {
    for (let fold = 0; fold < 24; fold++) {
      const turn = fold * Math.PI / 12
      const xOffset = Math.cos(turn) * width
      const zOffset = Math.sin(turn) * depth
      const lower = new THREE.Vector3(x + xOffset * 0.498, y - height / 2, z + zOffset * 0.498)
      const upper = new THREE.Vector3(x + xOffset * tapered, y + height / 2, z + zOffset * tapered)
      const axis = upper.clone().sub(lower)
      const middle = lower.lerp(upper, 0.5)
      const seam = block(1, 1, 1, middle.x, middle.y, middle.z, shade,
        new THREE.CylinderGeometry(width * 0.009, width * 0.011, axis.length(), 5))

      seam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())
    }
  }

  const diffuser = block(1, 1, 1, x, y - height * (index === 1 ? 0.26 : 0.46), z, glow,
    new THREE.CylinderGeometry(0.44, 0.44, 1, 32))

  diffuser.scale.set(width, height * 0.12, depth)
}

/** Applies a selected housing or shade while keeping the fixture layout, drop and light controls. */
export function ceilingDesign(block: Block, item: PlanItem, top: number, drop: number, paint: THREE.Material, metal: THREE.Material, glow: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (!design || !["lamp", "spot", "track"].includes(design.family)) {
    return false
  }

  const { family, index } = design
  const w = item.width / 100
  const d = item.depth / 100

  if (family === "spot") {
    const { across, deep } = spotGrid(item)
    const radius = BUILDER.scene.lights.spot.radius

    for (let col = 0; col < across; col++) {
      for (let row = 0; row < deep; row++) {
        const x = across === 1 ? 0 : (col / (across - 1) - 0.5) * w
        const z = deep === 1 ? 0 : (row / (deep - 1) - 0.5) * d
        const y = top - Math.max(0.008, drop * 0.56)
        const trim = block(1, 1, 1, x, y, z, metal,
          new THREE.CylinderGeometry(radius * [1, 1.24, 1.13, 1.22, 1.45][index], radius * 0.81, top - y, 28, 1, true))

        trim.rotation.z = index === 3 ? 0.30 : 0
        block(1, 1, 1, x, y - (index === 4 ? 0.015 : 0.007), z, glow,
          new THREE.CylinderGeometry(radius * (index === 4 ? 1.15 : 0.72), radius * 0.69, 0.012, 28))
        if (index === 2) {
          for (let rib = 0; rib < 3; rib++) {
            const ring = block(1, 1, 1, x, y + rib * 0.008, z, metal, new THREE.TorusGeometry(radius * 0.77, radius * 0.038, 6, 24))

            ring.rotation.x = Math.PI / 2
          }
        }
      }
    }
    return true
  }

  if (family === "track") {
    const rail = Math.min(d * 0.50, 0.045)

    block(w, rail, rail, 0, top - rail / 2, 0, metal)
    if (index === 3) {
      block(w * 0.90, rail * 0.50, rail * 0.80, 0, top - rail * 1.22, 0, glow)
      return true
    }

    const heads = trackHeads(item)
    const diameter = Math.min(d, w / heads) * 0.62

    for (let head = 0; head < heads; head++) {
      const x = ((head + 0.5) / heads - 0.5) * w
      const y = top - drop * 0.58

      block(rail * 0.68, Math.max(0.007, drop * 0.50 - rail), rail * 0.68, x, top - drop * 0.25, 0, metal)
      if (index === 4) {
        block(diameter, drop * 0.54, diameter, x, y, 0, paint)
        block(diameter * 0.82, drop * 0.05, diameter * 0.82, x, y - drop * 0.29, 0, glow)
      } else {
        shadePreset(block, { width: diameter, height: drop * 0.55, depth: diameter, x, y, z: 0 }, [0, 2, 1][index], paint, glow)
      }
    }
    return true
  }

  const ceiling = item.shape === ITEM_SHAPE.CeilingLamp
  const multi = item.shape === ITEM_SHAPE.Chandelier || /cluster/i.test(item.label)
  const linear = /linear/i.test(item.label)
  const starburst = /starburst/i.test(item.label)
  const count = multi ? (starburst ? 8 : /cluster|linear/i.test(item.label) ? 3 : 6) : 1
  // Leave visible gaps around all eight shades instead of overlapping neighboring drums.
  const size = starburst ? 0.21 : multi ? 0.29 : 1
  const height = drop * (ceiling ? 0.94 : starburst ? 0.29 : 0.53)
  const hub = top - drop * 0.13

  if (starburst) {
    const stem = Math.min(w, d) * 0.034

    block(stem, top - hub, stem, 0, (top + hub) / 2, 0, metal)
    block(stem * 3, drop * 0.075, stem * 3, 0, hub, 0, metal)
  } else if (multi) {
    block(linear ? w * 0.83 : w * 0.70, drop * 0.06, linear ? d * 0.13 : d * 0.68, 0, hub, 0, metal)
  }

  for (let light = 0; light < count; light++) {
    const angle = light * Math.PI * 2 / count
    const x = linear ? (light - (count - 1) / 2) * w * 0.29 : multi ? Math.cos(angle) * w * 0.33 : 0
    const z = multi && !linear ? Math.sin(angle) * d * 0.31 : 0
    const y = top - drop + height / 2 + (/cluster|starburst/i.test(item.label) ? (light % 3) * drop * 0.11 : 0)
    const stem = top - y - height / 2

    if (starburst) {
      const from = new THREE.Vector3(0, hub, 0)
      const at = new THREE.Vector3(x, y + height / 2, z)
      const span = at.clone().sub(from)
      const middle = from.clone().lerp(at, 0.5)
      const radius = Math.min(w, d) * 0.016
      const arm = block(1, 1, 1, middle.x, middle.y, middle.z, metal,
        new THREE.CylinderGeometry(radius, radius, span.length(), 12))

      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize())
    } else if (ceiling) {
      const height = Math.max(0.003, stem)
      const base = block(1, 1, 1, x, top - height / 2, z, metal, new THREE.CylinderGeometry(0.5, 0.5, 1, 36))

      base.scale.set(w * 0.92, height, d * 0.92)
    } else {
      block(Math.min(w, d) * 0.036, Math.max(0.005, stem), Math.min(w, d) * 0.036, x, top - stem / 2, z, metal)
    }
    shadePreset(block, { width: w * size, height, depth: d * size, x, y, z }, index, paint, glow)
  }

  return true
}

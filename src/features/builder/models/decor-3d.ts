import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"

import { surface } from "../scene/look-3d"
import { blockAdder, material } from "./blocks-3d"
import type { Block } from "./cabinet-3d"
import { surfaceLayout, type Accessory } from "./decor-layout"
import { disk, rod, rounded } from "./model-parts"
import type { PieceItem } from "./piece-kit"

/** The tag lets room lights use the selected lamp's actual shade position. */
export const LAMP_SHADE = "accessory-lamp-shade"

/** Add the chosen objects in local coordinates so editing, turning or moving the parent keeps the group together. */
export function dressSurface(parent: THREE.Group, item: PieceItem) {
  const placements = surfaceLayout(item)

  if (!placements.length) {
    return
  }

  const dark = material("#303236")
  const pale = material("#F4EADB", 0.39)

  for (const { kind, x, z, scale } of placements) {
    const group = new THREE.Group()
    const block = blockAdder(group, dark)

    group.position.set(x, item.height / 100, z)
    group.scale.setScalar(scale)
    parent.add(group)
    accessory(kind, block, dark, pale, item.decorations ?? [])
    batchDetails(group)
  }
}

/** Render small solid details together. Keep the lamp shade and mapped fabrics individually addressable. */
function batchDetails(group: THREE.Group) {
  const parts = group.children.filter((mesh): mesh is THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> =>
    mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial && !mesh.material.map && !mesh.name)

  if (parts.length < 3) {
    return
  }

  const details = parts.map((part) => {
    const source = part.geometry
    const geometry = source.index ? source.toNonIndexed() : source
    const count = geometry.getAttribute("position").count
    const colors = new Float32Array(count * 3)

    part.updateMatrix()
    geometry.applyMatrix4(part.matrix)

    for (let i = 0; i < count; i++) {
      part.material.color.toArray(colors, i * 3)
    }

    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))

    return geometry
  })
  const geometry = mergeGeometries(details)

  if (!geometry) {
    throw new Error("Incompatible decoration geometry")
  }

  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.57 }))

  mesh.castShadow = mesh.receiveShadow = true
  group.remove(...parts)
  group.add(mesh)
}

/** A turned ceramic vessel with a recessed lip and a closed base. */
function vessel(block: Block, profile: [number, number][], paint: THREE.Material) {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y))

  block(1, 1, 1, 0, 0, 0, paint, new THREE.LatheGeometry(points, 24))
}

function bouquet(block: Block, flowers: boolean, pale: THREE.Material) {
  const stem = material("#435840")
  const leaves = material("#70805B")
  const base = flowers ? 0.21 : 0.115

  if (flowers) {
    vessel(block, [[0, 0], [0.049, 0], [0.078, 0.08], [0.071, 0.14], [0.032, 0.185], [0.032, base], [0.026, base], [0, 0.18]], material("#B78567", 0.4))
  } else {
    disk(block, 0.155, base, 0.155, 0, base / 2, 0, pale, 0.73)
    disk(block, 0.14, 0.005, 0.14, 0, base, 0, material("#514537"))
  }

  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4
    const radius = 0.025 + i * 0.016
    const x = Math.sin(angle) * radius
    const z = Math.cos(angle) * radius
    const y = base + (flowers ? 0.22 : 0.12) - i * 0.012
    const leaf = block(1, 1, 1, x * 0.83, y - 0.025, z * 0.83, i % 2 ? leaves : stem, new THREE.SphereGeometry(1, 8, 6))

    leaf.scale.set(0.026, 0.066, 0.009)
    leaf.rotation.set(0.45 + i * 0.14, angle, 0, "YXZ")
    rod(block, [0, base - 0.012, 0], [x, y, z], 0.0025, stem)

    if (flowers) {
      block(1, 1, 1, x, y, z, pale, new THREE.DodecahedronGeometry(0.032))
    }
  }
}

function accessory(kind: Accessory, block: Block, dark: THREE.Material, pale: THREE.Material, names: string[]) {
  switch (kind) {
    case "plant":
    case "vase":
      bouquet(block, kind === "vase", pale)
      break
    case "books":
      for (const [i, color] of ["#4E625E", "#BC8760", "#E1D2B9"].entries()) {
        const w = 0.28 - 0.018 * i
        const y = 0.032 * i

        block(w, 0.032, 0.19, 0, y + 0.016, 0, material(color)).rotation.y = i * 0.09
        block(w - 0.01, 0.023, 0.192, 0, y + 0.016, 0, pale).rotation.y = i * 0.09
      }
      break
    case "lamp":
      disk(block, 0.15, 0.022, 0.15, 0, 0.011, 0, dark)
      disk(block, 0.018, 0.3, 0.018, 0, 0.16, 0, surface("#B89967", "brass", null))
      disk(block, 0.21, 0.185, 0.21, 0, 0.337, 0, surface("#FFF1D6", "linen", null), 1.37).name = LAMP_SHADE
      break
    case "bowl":
      vessel(block, [[0, 0], [0.064, 0], [0.12, 0.026], [0.151, 0.086], [0.144, 0.086], [0.112, 0.038], [0, 0.016]], dark)

      if (names.some((n) => /fruit/i.test(n))) {
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI * 0.4

          block(1, 1, 1, i ? Math.cos(angle) * 0.08 : 0, i ? 0.08 : 0.114, i ? Math.sin(angle) * 0.08 : 0,
            material(i % 2 ? "#B3AB50" : "#DB903C"), new THREE.SphereGeometry(0.044, 12, 8))
        }
      }
      break
    case "candles":
      for (const side of [-1, 1]) {
        const h = 0.2 + side * 0.035

        disk(block, 0.068, 0.024, 0.068, side * 0.064, 0.012, 0, dark)
        disk(block, 0.032, h, 0.032, side * 0.064, 0.024 + h / 2, 0, pale)
      }
      break
    case "monitor":
      block(0.24, 0.014, 0.16, 0, 0.007, 0)
      block(0.05, 0.21, 0.045, 0, 0.11, 0)
      rounded(block, 0.57, 0.33, 0.031, 0, 0.32, 0.031, 0.009, dark)
      block(0.545, 0.3, 0.003, 0, 0.32, 0.048, material("#182127", 0.18))
      break
    case "keyboard":
      rounded(block, 0.4, 0.019, 0.14, -0.035, 0.01, 0, 0.008, dark)
      rounded(block, 0.061, 0.035, 0.104, 0.24, 0.018, 0, 0.017, dark)
      break
    case "speaker":
      rounded(block, 0.78, 0.064, 0.089, 0, 0.032, 0, 0.019, dark)
      break
    case "soap":
      disk(block, 0.09, 0.19, 0.09, 0, 0.095, 0, pale)
      disk(block, 0.025, 0.05, 0.025, 0, 0.215, 0, dark)
      block(0.072, 0.016, 0.021, 0.023, 0.24, 0)
      break
    case "towels":
      for (let i = 0; i < 3; i++) {
        const towel = surface(i === 1 ? "#A1AEA9" : "#ECE5D8", "cotton", null)

        rounded(block, 0.32, 0.056, 0.27, 0, 0.028 + i * 0.055, 0, 0.026, towel)
      }
      break
    case "utensils":
      disk(block, 0.12, 0.16, 0.12, 0, 0.08, 0, dark)

      for (const side of [-1, 0, 1]) {
        rod(block, [0, 0.1, 0], [side * 0.063, 0.32, side * 0.032], 0.009, material("#C69765"))
      }
      break
  }
}

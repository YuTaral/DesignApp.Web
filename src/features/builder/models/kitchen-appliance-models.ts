import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { catalogDesign } from "../catalog/catalog-designs"
import { shade } from "../scene/floor-texture"
import type { Size } from "./model-parts"

type Product = Pick<PlanItem, "label" | "style" | "color">

/** Adds the chosen fridge, range or dishwasher construction to the floor unit. */
export function kitchenAppliance(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (!design || !["kitchenFridge", "kitchenCooker", "kitchenDishwasher"].includes(design.family)) {
    return false
  }

  const { w, d, h } = size
  const { family, index } = design
  const front = d / 2
  const dark = new THREE.MeshStandardMaterial({ color: "#292C2D", roughness: 0.6 })
  const steel = new THREE.MeshStandardMaterial({ color: "#C2C5C6", metalness: 0.75, roughness: 0.3 })
  const glass = new THREE.MeshStandardMaterial({ color: "#323D41", metalness: 0.45, roughness: 0.19 })
  const panel = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.63 })

  if (family === "kitchenFridge") {
    const wide = /american/i.test(item.label)
    const compact = /under-counter/i.test(item.label)
    const rim = index === 2 ? 0.042 : 0.011
    const doors = wide
      ? [[-w * 0.25, h * 0.5, w * 0.49, h * 0.96], [w * 0.25, h * 0.5, w * 0.49, h * 0.96]]
      : compact
        ? [[0, h * 0.51, w * 0.96, h * 0.94]]
        : [[0, h * 0.64, w * 0.96, h * 0.71], [0, h * 0.147, w * 0.96, h * 0.26]]

    block(w, h, d * 0.89, 0, h / 2, -d * 0.055, dark,
      new RoundedBoxGeometry(w, h, d * 0.89, 3, 0.014))
    for (const [x, y, width, height] of doors) {
      const doorDepth = d * 0.11
      const edgeX = wide ? x - Math.sign(x) * width * 0.36 : x - width * 0.37
      const pullY = y + height * 0.20

      block(width, height, doorDepth, x, y, front - doorDepth / 2, paint,
        new RoundedBoxGeometry(width, height, doorDepth, 3, Math.min(rim, doorDepth * 0.48)))
      if (index === 0 || index === 2) {
        const handle = index === 2 ? width * 0.26 : height * 0.32

        block(index === 2 ? handle : 0.018, index === 2 ? 0.023 : handle, 0.029, edgeX + (index === 2 ? width * 0.11 : 0), pullY, front + 0.018, steel)
      } else if (index === 1 || index === 3) {
        block(index === 1 ? width * 0.68 : 0.014, index === 1 ? 0.024 : height * 0.27, 0.005,
          index === 1 ? x : edgeX, index === 1 ? y + height * 0.38 : pullY, front + 0.002, dark)
      } else {
        for (const side of [-1, 1]) {
          block(width * 0.92, 0.027, 0.012, x, y + side * height * 0.44, front + 0.004, panel)
          block(0.027, height * 0.88, 0.012, x + side * width * 0.445, y, front + 0.004, panel)
        }
        block(1, 1, 1, edgeX, pullY, front + 0.018, steel, new THREE.SphereGeometry(0.016, 12, 8))
      }
    }

    if (index === 3) {
      const x = wide ? w * 0.30 : w * 0.29

      block(w * 0.15, h * 0.085, 0.008, x, h * 0.79, front + 0.004, glass)
      block(w * 0.07, h * 0.008, 0.011, x, h * 0.796, front + 0.005, steel)
    }

    return true
  }

  block(w, h, d, 0, h / 2, 0, paint,
    new RoundedBoxGeometry(w, h, d, 3, 0.015))
  if (family === "kitchenDishwasher") {
    block(w * 0.91, h * 0.035, 0.008, 0, h * 0.10, front, dark)
    if (index === 1) {
      block(w * 0.96, h * 0.095, 0.012, 0, h * 0.925, front, dark)
      block(w * 0.35, h * 0.022, 0.013, -w * 0.15, h * 0.926, front + 0.003, glass)
      for (let i = 0; i < 4; i++) {
        block(w * 0.028, h * 0.011, 0.02, w * (0.09 + i * 0.07), h * 0.925, front, steel)
      }
    } else if (index === 2) {
      block(w * 0.72, 0.024, 0.025, 0, h * 0.78, front + 0.026, steel)
      for (const side of [-1, 1]) {
        block(0.019, 0.022, 0.039, side * w * 0.31, h * 0.78, front + 0.013, steel)
      }
    } else if (index === 3) {
      block(w * 0.54, h * 0.07, 0.007, 0, h * 0.87, front + 0.004, dark)
      block(w * 0.54, h * 0.015, 0.016, 0, h * 0.895, front + 0.008, paint)
    } else if (index === 4) {
      for (const side of [-1, 1]) {
        block(w * 0.94, h * 0.062, 0.014, 0, h * (0.52 + side * 0.36), front + 0.005, panel)
        block(w * 0.068, h * 0.72, 0.014, side * w * 0.432, h * 0.52, front + 0.005, panel)
      }
      block(w * 0.28, 0.020, 0.025, 0, h * 0.86, front + 0.020, steel)
    }

    return true
  }

  block(w * 0.96, 0.018, d * 0.9, 0, h - 0.005, 0, index === 0 || index === 4 ? steel : glass)
  block(w * 0.92, h * 0.10, 0.012, 0, h * 0.89, front, steel)
  const ovens = w >= 0.85 ? 2 : 1

  for (let i = 0; i < ovens; i++) {
    const ovenWidth = w / ovens
    const x = ovenWidth * (i + 0.5) - w / 2

    block(ovenWidth * 0.88, h * 0.60, 0.016, x, h * 0.45, front, glass)
    block(ovenWidth * 0.70, 0.023, 0.026, x, h * 0.73, front + 0.02, steel)
  }

  const burners = w >= 0.85 ? 5 : 4
  for (let i = 0; i < burners; i++) {
    const x = i === 4 ? 0 : (i % 2 - 0.5) * w * 0.57
    const z = i < 2 ? -d * 0.24 : i < 4 ? d * 0.20 : 0
    const radius = Math.min(d * 0.13, w * 0.13) * (i % 2 ? 1 : 0.84)

    block(1, 1, 1, w * ((i + 0.5) / burners - 0.5) * 0.84, h * 0.89, front + 0.014, dark,
      new THREE.CylinderGeometry(0.015, 0.015, 0.024, 14)).rotation.x = Math.PI / 2
    if (index === 3 && i % 2 === 1) {
      if (i === 1) {
        const border = new THREE.MeshStandardMaterial({ color: "#a3a5a7", roughness: 0.62 })

        block(radius * 1.65, 0.002, d * 0.66, x, h + 0.006, -d * 0.02, border)
        block(radius * 1.55, 0.003, d * 0.64, x, h + 0.008, -d * 0.02, glass)
      }
      continue
    }

    if (index === 0 || index === 4) {
      block(1, 1, 1, x, h + 0.009, z, dark, new THREE.CylinderGeometry(radius, radius, 0.022, 32))
      if (index === 0) {
        block(radius * 2.45, 0.017, 0.014, x, h + 0.022, z, dark)
        block(0.014, 0.017, radius * 2.45, x, h + 0.022, z, dark)
      }
    } else {
      for (const r of index === 2 ? [radius * 0.67, radius] : [radius]) {
        block(1, 1, 1, x, h + 0.006, z, steel, new THREE.RingGeometry(r - 0.003, r, 40)).rotation.x = -Math.PI / 2
      }
    }
  }

  return true
}

/** Adds the selected extractor silhouette while keeping the wall mounting position and finish. */
export function kitchenHood(block: Block, item: Product, { w, d, h, bottom }: Size & { bottom: number }, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (design?.family !== "kitchenHood") {
    return false
  }

  const { index } = design
  const dark = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.46), roughness: 0.64 })
  const metal = new THREE.MeshStandardMaterial({ color: "#737878", roughness: 0.40, metalness: 0.62 })
  const light = new THREE.MeshStandardMaterial({ color: "#e5d4b8", emissive: "#c5a176", emissiveIntensity: 0.3 })
  const canopy = h * [0.35, 0.72, 0.76, 0.28, 0.94][index]
  const chimney = h - canopy

  if (index === 0 || index === 1) {
    const mesh = block(1, 1, 1, 0, bottom + canopy / 2, d * 0.50, paint,
      new THREE.CylinderGeometry((index === 0 ? 0.48 : 0.34) * Math.SQRT1_2, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4))

    mesh.scale.set(w * 0.98, canopy, d * 0.98)
  } else if (index === 2) {
    const face = block(w * 0.97, canopy, d * 0.12, 0, bottom + canopy * 0.48, d * 0.50, paint)

    face.rotation.x = -0.65
    block(w * 0.86, canopy * 0.38, d * 0.32, 0, bottom + canopy * 0.61, d * 0.18, paint)
  } else {
    block(w, canopy, d * (index === 4 ? 0.64 : 0.98), 0, bottom + canopy / 2, d * (index === 4 ? 0.32 : 0.5), paint)
    if (index === 4) {
      block(w, h * 0.09, d * 0.14, 0, bottom + h * 0.05, d * 0.68, metal)
    }
  }

  if (index < 4) {
    block(w * (index === 1 ? 0.34 : 0.50), chimney, d * 0.57, 0, bottom + canopy + chimney / 2, d * 0.38, paint)
  }

  block(w * 0.76, 0.012, d * 0.45, 0, bottom + 0.004, d * 0.40, dark)
  for (const side of [-1, 1]) {
    block(w * 0.12, 0.014, d * 0.08, side * w * 0.32, bottom + 0.003, d * 0.57, light)
  }

  return true
}

import * as THREE from "three"

import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { catalogDesign } from "../catalog/catalog-designs"
import { shade } from "../scene/floor-texture"

/** Draws modeled panel joints, shelf supports, and edge profiles on kitchen wall pieces. */
export function kitchenWallDetail(block: Block, item: Pick<PlanItem, "label" | "style" | "color">,
  { w, d, h, bottom }: { w: number; d: number; h: number; bottom: number }, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (!design || (design.family !== "kitchenStone" && design.family !== "kitchenShelf")) {
    return false
  }

  const { family, index } = design
  const metal = new THREE.MeshStandardMaterial({ color: "#505151", metalness: 0.62, roughness: 0.38 })
  const edge = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.70), roughness: 0.65 })

  if (family === "kitchenStone") {
    const border = Math.min(w, h) * 0.072
    const front = Math.max(0.026, d)
    const board = index === 0 ? front * 0.47 : front
    const panelWidth = index === 1 ? w - 2 * border : w
    const panelHeight = index === 1 ? h - 2 * border : h

    if (index === 2) {
      for (const side of [-1, 1]) {
        block(w / 2 - 0.004, h, front, side * w / 4, bottom + h / 2, front / 2, paint)
      }
    } else {
      block(panelWidth, panelHeight, board, 0, bottom + h / 2, board / 2, paint)
    }

    if (index === 1 || index === 4) {
      const rail = index === 1 ? border : Math.min(w, h) * 0.016
      const finish = index === 1 ? edge : metal

      for (const side of [-1, 1]) {
        block(rail, h, front * 1.6, side * (w - rail) / 2, bottom + h / 2, front * 0.76, finish)
        block(w - 2 * rail, rail, front * 1.6, 0, bottom + (h + side * (h - rail)) / 2, front * 0.76, finish)
      }
    }
    if (index === 3) {
      const projection = Math.min(w * 0.10, 0.135)

      block(w, Math.min(h * 0.06, 0.043), projection, 0, bottom + h * 0.96, projection / 2, paint)
    }

    return true
  }

  const count = /^three/i.test(item.label) ? 3 : /shelf$/i.test(item.label) ? 1 : 2
  const board = Math.min(d * 0.17, Math.max(h * 0.14, 0.025))
  const support = Math.min(0.15, d * 0.53)
  const first = bottom + board / 2
  const last = first + Math.max(0, h - board)
  const rail = Math.min(0.026, d * 0.13)
  const x = w * 0.38

  for (let i = 0; i < count; i++) {
    const y = count === 1 ? first : first + i * (last - first) / (count - 1)

    block(w, board * (index === 0 ? 1.34 : 1), d, 0, y, d / 2, paint)
    if (index === 3) {
      block(w * 0.98, rail, rail, 0, y + board / 2, d * 0.97, edge)
    }
    for (const side of [-1, 1]) {
      if (index === 1) {
        block(rail, support, rail, side * x, y - support / 2, rail, metal)
        block(rail, rail, d * 0.76, side * x, y - board / 2, d * 0.38, metal)
        block(rail, Math.hypot(support, d * 0.63), rail, side * x, y - support / 2, d * 0.33, metal)
          .rotateX(Math.atan2(d * 0.63, support))
      } else if (index === 3) {
        block(rail, rail * 2.8, rail, side * w * 0.47, y + rail, d * 0.95, edge)
      }
    }
  }

  if (index === 2 || index === 4) {
    const height = count === 1 ? support * 1.48 : last - first + board * 1.4
    const y = (first + last) / 2 + (count === 1 ? height * 0.46 : 0)

    for (const side of [-1, 1]) {
      if (index === 2) {
        block(board, height, d, side * (w - board) / 2, y, d / 2, paint)
      } else {
        for (const z of [rail, d - rail]) {
          block(rail, height, rail, side * x, y, z, metal)
        }
        block(rail, rail, d, side * x, y + height / 2, d / 2, metal)
      }
    }
  }

  return true
}

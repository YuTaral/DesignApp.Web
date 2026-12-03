import * as THREE from "three"

import { ITEM_FORM } from "@/lib/constants"
import type { PlanItem } from "./api"
import type { Block } from "./cabinet-3d"

type Size = { w: number; d: number; h: number }
type Product = Pick<PlanItem, "label" | "form" | "style">

/** Draws a coffee-table preset within the selected top outline and dimensions. */
export function coffeeTablePreset(block: Block, item: Product, { w, d, h }: Size, paint: THREE.Material) {
  const design = item.style

  if (!/\b(?:coffee|side|console) table\b/i.test(item.label) || (design !== "CrossedTrestle" && design !== "MetalGlass"
    && design !== "PedestalTop" && design !== "OpenShelf" && design !== "DrawerStorage")) {
    return false
  }

  const round = item.form === ITEM_FORM.Round || /side table/i.test(item.label) && !/square/i.test(item.label)
  const span = Math.min(w, d)
  const metal = design === "MetalGlass"
  const thick = Math.min(h * (design === "CrossedTrestle" ? 0.18 : 0.08), span * 0.13)
  const rail = Math.min(span * 0.08, h * 0.09)
  const bottom = h - thick
  const support = metal ? new THREE.MeshStandardMaterial({ color: "#292b2e", metalness: 0.70, roughness: 0.36 }) : paint
  const top = metal ? new THREE.MeshPhysicalMaterial({ color: "#afc8c7", opacity: 0.47, transparent: true, roughness: 0.13, depthWrite: false }) : paint
  const slab = (wide: number, deep: number, height: number, y: number, look: THREE.Material, taper = 1) => {
    if (!round) {
      return block(wide, height, deep, 0, y, 0, look)
    }

    const disk = block(1, 1, 1, 0, y, 0, look, new THREE.CylinderGeometry(0.5, 0.5 * taper, 1, 48))

    disk.scale.set(wide, height, deep)
    return disk
  }

  slab(w, d, thick, h - thick / 2, top, design === "PedestalTop" ? 0.88 : 1).castShadow = !metal

  if (design === "PedestalTop") {
    const column = block(1, 1, 1, 0, bottom / 2, 0, paint, new THREE.CylinderGeometry(span * 0.16, span * 0.25, bottom, 32))

    column.castShadow = true
    slab(w * 0.65, d * 0.65, rail, rail / 2, paint)
    if (!round) {
      slab(w * 0.94, d * 0.91, thick * 0.45, bottom - thick * 0.225, paint)
    }

    return true
  }

  if (design === "CrossedTrestle") {
    const reach = d * 0.61
    const diagonal = Math.hypot(reach, bottom)

    for (const end of [-1, 1]) {
      for (const slope of [-1, 1]) {
        block(rail * 1.65, diagonal, rail, end * w * 0.28, bottom / 2, 0, paint).rotation.x = slope * Math.atan2(reach, bottom)
      }
    }

    block(w * 0.56, rail, rail, 0, bottom * 0.48, 0, paint)
    return true
  }

  const x = w * 0.30
  const z = d * 0.30

  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      block(rail, bottom, rail, end * x, bottom / 2, side * z, support)
    }

    if (metal) {
      block(rail, rail, 2 * z, end * x, rail * 0.6, 0, support)
      block(rail, rail, 2 * z, end * x, bottom - rail / 2, 0, support)
      block(2 * x, rail, rail, 0, bottom - rail / 2, end * z, support)
    }
  }

  if (design === "OpenShelf") {
    slab(w * 0.74, d * 0.74, thick, h * 0.28, paint)
  }

  if (design === "DrawerStorage") {
    block(w * 0.71, bottom * 0.32, d * 0.63, 0, bottom * 0.84, 0, paint)
    block(w * 0.64, bottom * 0.23, rail * 0.4, 0, bottom * 0.83, d * 0.32, paint)
    block(w * 0.21, rail * 0.32, rail * 0.5, 0, bottom * 0.77, d * 0.33, new THREE.MeshStandardMaterial({ color: "#382d29" }))
  }

  return true
}

/** Draws the storage and equipment frontage of a TV stand or media unit. */
export function mediaStandPreset(block: Block, item: Product, { w, d, h }: Size, paint: THREE.Material) {
  const design = item.style

  if (!/\b(?:TV (?:stand|media unit)|sideboard|highboard)\b/i.test(item.label) || (design !== "OpenMedia" && design !== "SlattedMedia"
    && design !== "DrawerMedia" && design !== "GlassMedia" && design !== "ShakerMedia")) {
    return false
  }

  const raised = design === "DrawerMedia" || design === "GlassMedia"
  const base = h * (raised ? 0.19 : 0.08)
  const board = Math.min(w * 0.06, d * 0.12, h * 0.09)
  const front = d / 2
  const clear = h - base - 2 * board
  const middle = base + board + clear / 2
  const hardware = new THREE.MeshStandardMaterial({ color: "#353437", metalness: 0.62, roughness: 0.35 })
  const recess = new THREE.MeshStandardMaterial({ color: "#292627", roughness: 0.82 })

  block(w, board, d, 0, h - board / 2, 0, paint)
  block(w, board, d, 0, base + board / 2, 0, paint)
  block(w, clear, board, 0, middle, board / 2 - front, recess)

  for (const side of [-1, 1]) {
    block(board, clear, d, side * (w - board) / 2, middle, 0, paint)

    if (raised) {
      for (const depth of [-1, 1]) {
        block(board, base, board, side * w * 0.41, base / 2, depth * d * 0.39, hardware)
      }
    }
  }

  if (!raised) {
    block(w * 0.9, base, d * 0.78, 0, base / 2, -d * 0.04, recess)
  }

  if (design === "OpenMedia") {
    block(w - 2 * board, board, d * 0.9, 0, middle, 0, paint)
    block(board, clear, d * 0.9, 0, middle, 0, paint)
    return true
  }

  if (design === "DrawerMedia") {
    for (const row of [-1, 1]) {
      const y = middle + row * clear * 0.25

      block(w - board * 2.5, clear * 0.47, board, 0, y, front - board / 2, paint)
      block(w * 0.25, board * 0.24, board * 0.38, 0, y + clear * 0.10, front, hardware)
    }

    return true
  }

  const panel = w * 0.29
  const frame = Math.min(board * 0.85, panel * 0.08)
  const glass = design === "GlassMedia" ? new THREE.MeshPhysicalMaterial({ color: "#809493", transparent: true, opacity: 0.52, roughness: 0.2 }) : null

  block(w * 0.40, board, d * 0.91, 0, middle, 0, paint)

  for (const side of [-1, 1]) {
    const x = side * w * 0.31

    block(board, clear, d * 0.92, side * w * 0.18, middle, 0, paint)
    if (glass) {
      block(panel * 0.92, board, d * 0.8, x, middle, 0, paint)
    }
    block(panel, clear * 0.94, board * 0.45, x, middle, front - board * 0.55, glass ?? paint)

    if (design === "SlattedMedia") {
      for (let slat = -5; slat <= 5; slat++) {
        block(panel * 0.053, clear * 0.93, board * 0.26, x + slat * panel / 12, middle, front - board * 0.13, paint)
      }
    } else {
      for (const edge of [-1, 1]) {
        block(frame, clear * 0.95, board * 0.35, x + edge * (panel - frame) / 2, middle, front - board * 0.18, paint)
        block(panel, frame, board * 0.35, x, middle + edge * (clear * 0.95 - frame) / 2, front - board * 0.18, paint)
      }
    }

    block(board * 0.35, clear * 0.21, board * 0.40, x - side * panel * 0.33, middle, front, hardware)
  }

  return true
}

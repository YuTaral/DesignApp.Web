import * as THREE from "three"

import { ITEM_FORM } from "@/lib/constants"
import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { shade } from "../scene/floor-texture"
import { catalogDesign, presetDesign } from "../catalog/catalog-designs"
import type { WallSize } from "./model-parts"

/** A panel element drawn a short distance in front of the wall or glass. */
function frame(block: Block, w: number, h: number, rail: number, y: number, z: number, depth: number, look: THREE.Material) {
  for (const side of [-1, 1]) {
    block(rail, h, depth, side * (w - rail) / 2, y, z, look)
    block(w - 2 * rail, rail, depth, 0, y + side * (h - rail) / 2, z, look)
  }
}

/** Adds construction details to the existing openings without changing their cutouts. */
export function openingPreset(block: Block, item: PlanItem, { w, h, bottom }: Omit<WallSize, "d">, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (!design || (design.family !== "window" && design.family !== "door" && design.family !== "opening")) {
    return
  }

  const { family, index } = design
  const rail = Math.min(w, h) * 0.045
  const accent = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.64), roughness: 0.58 })

  if (family === "window") {
    const arch = item.form === ITEM_FORM.Arched ? Math.min(w / 2, h * 0.6) : 0
    const y = bottom + (h - arch) / 2
    const height = h - arch

    if (/sliding glass door/i.test(item.label)) {
      // The meeting stile stays vertical regardless of the finish picked for a sliding door.
      const stile = rail * [0.38, 0.65, 0.58, 0.70, 0.82][index]
      const track = rail * [0.38, 0.45, 0.72, 0.60, 1.1][index]

      block(stile, h - rail, 0.038, 0, bottom + h / 2, 0.059, paint)
      block(rail * 0.30, rail * (index === 3 ? 2.4 : 1.65), 0.021, rail * 1.1, bottom + h * 0.46, 0.083, accent)
      block(w - rail, track, 0.032, 0, bottom + rail * 0.57, 0.060, paint)

      if (index === 4) {
        block(w - rail, rail * 0.72, 0.041, 0, bottom + h * 0.76, 0.064, paint)
      }

      return
    }

    if (index === 0) {
      if (arch === 0) {
        frame(block, w - rail, height, rail * 0.30, y, 0.068, 0.014, accent)
      } else {
        // Follow the curved frame with an inset glazing bead around the uninterrupted pane.
        const bead = rail * 0.3
        const inset = arch - rail / 2
        const crown = block(1, 1, 1, 0, bottom + height, 0.068, accent,
          new THREE.RingGeometry(inset - bead, inset, 32, 1, 0, Math.PI))

        crown.scale.x = (w - rail) / (2 * inset)
        for (const side of [-1, 1]) {
          block(bead, height, 0.014, side * (w - rail - bead) / 2, y, 0.068, accent)
        }
        block(w - rail, bead, 0.014, 0, bottom + rail / 2, 0.068, accent)
      }
      return
    }

    if (index === 1 || index === 3 || index === 4) {
      const mullions = index === 3 ? [-0.24, 0, 0.24] : [0]

      for (const x of mullions) {
        const rise = arch * Math.sqrt(1 - (2 * x) ** 2)
        const length = height + rise - rail

        block(rail * 0.62, length, 0.04, x * w, bottom + length / 2, 0.062, paint)
      }
    }

    if (index >= 2) {
      const rows = index === 3 ? [0.26, 0.53, 0.77] : [index === 2 ? 0.51 : 0.75]

      for (const row of rows) {
        block(w - rail, rail * 0.83, 0.046, 0, bottom + height * row, 0.063, paint)
      }
    }

    if (index === 1 || index === 2) {
      block(rail * 0.33, rail * 1.5, 0.022, w * (index === 1 ? 0.06 : 0.14), y, 0.087, accent)
    }
    return
  }

  if (family === "opening") {
    const arch = item.form === ITEM_FORM.Arched ? Math.min(w / 2, h * 0.6) : 0
    const sideHeight = h - arch
    const width = rail * [0.33, 1.32, 1, 0.60, 1.45][index]

    for (const side of [-1, 1]) {
      block(width, sideHeight, 0.025 + index * 0.01, side * (w - width) / 2, bottom + sideHeight / 2, 0.025, index >= 2 ? accent : paint)
    }

    if (arch > 0) {
      const ring = block(1, 1, 1, 0, bottom + sideHeight, 0.054, index === 3 ? accent : paint,
        new THREE.RingGeometry(Math.max(0.001, arch - width), arch, 32, 1, 0, Math.PI))

      ring.scale.x = w / (2 * arch)
    } else {
      block(w, width, 0.06, 0, bottom + h - width / 2, 0.035, paint)
    }
    if (index === 2 || index === 4) {
      block(w, rail * 0.44, 0.07, 0, bottom + h - rail / 2, 0.040, accent)
    }
    return
  }

  const leaves = w > 1.2 ? 2 : 1
  const leaf = (w - 2 * rail) / leaves

  for (let n = 0; n < leaves; n++) {
    const x = (n - (leaves - 1) / 2) * leaf
    const handle = (n === 1 ? -1 : 1) * leaf * 0.34 + x

    if (index === 0) {
      block(leaf * 0.88, h * 0.86, 0.016, x, h * 0.48, 0.041, paint)
    } else if (index === 3) {
      for (let plank = -2; plank <= 2; plank++) {
        block(leaf * 0.15, h * 0.86, 0.011, x + plank * leaf * 0.16, h / 2, 0.047, paint)
      }
    } else {
      const panels = index === 4 ? [0.19, 0.47, 0.75] : [0.25, 0.69]

      for (const y of panels) {
        const glazing = index === 2 && y > 0.5
        const pane = glazing ? new THREE.MeshStandardMaterial({ color: "#a9c5cb", metalness: 0.26, roughness: 0.13, transparent: true, opacity: 0.48 }) : accent

        block(leaf * 0.68, h * (glazing ? 0.43 : index === 4 ? 0.23 : 0.32), 0.022, x, h * y, 0.048, pane)
      }
    }

    block(rail * (index === 3 ? 0.35 : 1.6), rail * (index === 3 ? 3 : 0.40), 0.028, handle, h * 0.51, 0.073, accent)
  }
}

/** Builds screen and frame details, preserving the original face material used by the room guide. */
function facePreset(block: Block, { w, d, h, bottom }: WallSize, index: number, paint: THREE.Material, accent: THREE.Material,
  face: THREE.Material, contour: "tv" | "round" | "arch" | "rectangular", slimProfile = 0.024) {
  const y = bottom + h / 2
  const tv = contour === "tv"
  const edge = Math.min(w, h) * (tv ? [0.018, 0.063, 0.035, 0.075, 0.028][index] : [slimProfile, 0.12, 0.07, 0.085, 0.095][index])
  const z = tv && index === 3 ? d * 0.74 : d * 0.96
  const bar = tv && index === 2 ? h * 0.12 : 0

  if (contour === "round" || contour === "arch") {
    const outline = (width: number, height: number) => {
      const curve = new THREE.Shape()

      if (contour === "round") {
        curve.absellipse(0, y, width / 2, height / 2, 0, 2 * Math.PI, false, 0)
      } else {
        const radius = Math.min(width / 2, height * 0.45)

        curve.moveTo(-width / 2, y - height / 2)
        curve.lineTo(width / 2, y - height / 2)
        curve.lineTo(width / 2, y + height / 2 - radius)
        curve.absellipse(0, y + height / 2 - radius, width / 2, radius, 0, Math.PI, false, 0)
      }
      curve.closePath()
      return new THREE.ShapeGeometry(curve, 32)
    }
    const back = block(1, 1, 1, 0, 0, d * 0.81, paint, outline(w, h))
    back.castShadow = false
    if (index > 0) {
      block(1, 1, 1, 0, 0, d * 0.89, accent, outline(w - edge, h - edge))
    }
    const mirror = block(1, 1, 1, 0, 0, z, face, outline(w - 2 * edge, h - 2 * edge))

    mirror.userData.content = true
    return
  }

  block(w, h, d * 0.50, 0, y, d * 0.25, paint)
  if (tv && index === 4) {
    const halo = new THREE.MeshStandardMaterial({ color: "#ffc780", emissive: "#ffc780", emissiveIntensity: 0.75 })

    frame(block, w, h, edge, y, d * 0.46, d * 0.15, halo)
  }

  frame(block, w, h, edge, y, d * 0.81, d * 0.38, paint)
  if ((!tv && index > 0) || (tv && index === 1)) {
    frame(block, w - edge, h - edge, edge * 0.54, y, d * 0.90, d * 0.20, accent)
  }

  const panel = block(w - 2 * edge, h - 2 * edge - bar, d * 0.10, 0, y + bar / 2, z, face)

  panel.userData.content = true
  if (bar) {
    const grille = new THREE.MeshStandardMaterial({ color: "#343537", roughness: 0.88 })

    block(w - 2 * edge, bar, d * 0.20, 0, bottom + edge + bar / 2, d * 0.94, grille)
  }
}

/** Draws an analogue dial, including Roman hour markings when selected. */
function clock(block: Block, { w, d, h, bottom }: WallSize, index: number, paint: THREE.Material, accent: THREE.Material) {
  const diameter = Math.min(w, h) * (index === 4 ? 0.74 : 0.98)
  const y = bottom + (index === 4 ? h - diameter / 2 : h / 2)
  const dial = document.createElement("canvas")

  dial.width = dial.height = 256
  const ctx = dial.getContext("2d")!
  const roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]

  ctx.fillStyle = "#ebe6d9"
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = "#332b25"
  ctx.font = "bold 18px serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (let hour = 0; hour < 12; hour++) {
    const angle = hour * Math.PI / 6
    const x = 128 + Math.sin(angle) * 103
    const yMark = 128 - Math.cos(angle) * 103

    if (index === 2) {
      ctx.fillText(roman[hour], x, yMark)
    } else {
      ctx.fillRect(x - (index === 1 ? 4 : 2), yMark - 4, index === 1 ? 8 : 4, 8)
    }
  }

  if (index === 3 || index === 4) {
    block(w, h, d * 0.85, 0, bottom + h / 2, d * 0.425, paint)
  } else {
    // A round case from the wall up to the dial.
    block(1, 1, 1, 0, y, d * 0.45, paint, new THREE.CylinderGeometry(diameter / 2, diameter / 2, d * 0.90, 48)).rotation.x = Math.PI / 2
  }

  const texture = new THREE.CanvasTexture(dial)
  texture.colorSpace = THREE.SRGBColorSpace
  const rimWidth = [0.026, 0.06, 0.08, 0.04, 0.05][index]
  const face = block(1, 1, 1, 0, y, d * 0.92, new THREE.MeshStandardMaterial({ map: texture }), new THREE.CircleGeometry(diameter * (0.50 - rimWidth), 48))
  face.userData.keepUvs = true
  const rim = block(1, 1, 1, 0, y, d * 0.94, paint, new THREE.RingGeometry(diameter * (0.50 - rimWidth), diameter * 0.50, 48))
  rim.castShadow = false
  if (index === 2) {
    const bevel = block(1, 1, 1, 0, y, d * 0.98, accent, new THREE.RingGeometry(diameter * 0.46, diameter * 0.475, 48))

    bevel.castShadow = false
  }

  for (const [length, angle] of [[0.24, -0.83], [0.32, 0.56]]) {
    block(diameter * 0.025, diameter * length, d * 0.10, Math.sin(-angle) * diameter * length / 2,
      y + Math.cos(angle) * diameter * length / 2, d, accent).rotation.z = angle
  }

  if (index === 4) {
    block(w * 0.025, h * 0.20, d * 0.10, 0, bottom + h * 0.16, d, accent)
    block(1, 1, 1, 0, bottom + h * 0.09, d * 1.06, accent, new THREE.CircleGeometry(w * 0.075, 24))
  }
}

/** Builds living-room wall products with the selected framing, shelving or grille construction. */
export function livingWallPreset(block: Block, item: PlanItem, size: WallSize, paint: THREE.Material, face?: THREE.Material) {
  const design = presetDesign(item.label, item.style)
  const { w, d, h, bottom } = size
  const label = item.label.toLowerCase()
  const artCount = label === "pair of framed prints" ? 2 : label === "set of three framed prints" ? 3 : label === "gallery wall of framed prints" ? 6 : 0

  if (artCount && face) {
    const accent = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.64), roughness: 0.63 })
    const columnCount = Math.min(artCount, 3)
    const step = w / columnCount

    // A group occupies one plan box, but the guide needs an individual visible frame around each print.
    for (let index = 0; index < artCount; index++) {
      const column = index % columnCount
      const x = -w / 2 + step * (column + 0.5)
      const height = artCount === 6 ? h * (column === 1 ? 0.38 : 0.43) : h
      const y = bottom + (artCount === 6 ? (index < 3 ? 0.06 : 0.51) * h : 0)
      const offsetBlock: Block = (bw, bh, bd, px, py, pz, look, geometry) =>
        block(bw, bh, bd, x + px, py, pz, look, geometry)

      facePreset(offsetBlock, { w: step * 0.89, d, h: height, bottom: y }, design?.index ?? 0, paint, accent, face, "rectangular", design?.index === 0 ? 0.012 : undefined)
    }
    return true
  }

  if (!design || !["tv", "picture", "clock", "shelf", "niche", "radiator", "air"].includes(design.family)) {
    return false
  }

  const { family, index } = design
  const y = bottom + h / 2
  const accent = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.44), roughness: 0.63 })
  const panel = Math.min(w, h) * 0.11

  if (family === "tv" || family === "picture") {
    const contour = family === "tv" ? "tv" : /round mirror/i.test(item.label) ? "round" : /arched .*mirror/i.test(item.label) ? "arch" : "rectangular"

    facePreset(block, size, index, paint, accent, face ?? accent, contour)
  } else if (family === "clock") {
    clock(block, size, index, paint, accent)
  } else if (family === "shelf" || family === "niche") {
    if (family === "niche") {
      const arch = item.form === ITEM_FORM.Arched ? Math.min(w / 2, h * 0.6) : 0
      const inner = index === 1
        ? new THREE.MeshStandardMaterial({ color: shade(item.color, 0.68), roughness: 0.82 })
        : accent

      block(w, h - arch, 0.002, 0, bottom + (h - arch) / 2, 0.002, inner)
      if (arch) {
        const head = block(1, 1, 1, 0, bottom + h - arch, 0.002, inner, new THREE.CircleGeometry(arch, 32, 0, Math.PI))
        head.scale.x = w / (2 * arch)
      }
      const levels = index === 2 ? [0.44] : index === 3 ? [0.28, 0.56] : []

      for (const level of levels) {
        block(w * 0.94, panel * 0.40, d, 0, bottom + h * level, d / 2, paint)
      }

      if (index === 4) {
        block(w * 0.82, panel * 0.24, d * 0.38, 0, bottom + (h - arch) * 0.91, d * 0.51,
          new THREE.MeshStandardMaterial({ color: "#ffe0a2", emissive: "#ffda8b", emissiveIntensity: 0.7 }))
      }
      block(w, panel * (index === 0 ? 0.17 : 0.58), d, 0, bottom, d / 2, paint)
    } else {
      const pair = label === "two floating shelves with books"
      const tier = index === 4 || pair
      // Thin catalog shelves give the depth of a board. Space a new tier below that board on existing plans.
      const shelfSpan = tier ? Math.max(h, Math.min(0.23, bottom + h)) : h
      const upper = bottom + h - panel / 2
      const lower = tier ? upper - shelfSpan + panel : bottom + panel / 2

      block(w, panel, d, 0, index === 1 && !tier ? bottom + h * 0.68 : lower, d / 2, paint)

      if (tier || index === 2) {
        block(w, panel, d, 0, upper, d / 2, paint)
      }

      if (index === 2) {
        for (const side of [-1, 1]) {
          block(panel, h, d, side * (w - panel) / 2, y, d * 0.40, paint)
        }
      }

      if (index === 1) {
        for (const side of [-1, 1]) {
          block(Math.max(panel, 0.014), Math.max(h * 0.66, 0.10), d * 0.40,
            side * (w - panel) * 0.32, (tier ? lower : bottom + h * 0.68) - Math.max(h * 0.66, 0.10) / 2, d * 0.40, paint)
        }
      }

      if (index === 3) {
        block(w, h * 0.27, panel, 0, bottom + h * 0.135, d - panel / 2, accent)
      }
    }
  } else {
    const horizontal = family === "air" || index === 2
    const slots = family === "air" ? [1, 6, 2, 8, 1][index] : [9, 14, 6, 12, 8][index]
    const open = family === "radiator" && (index === 0 || index === 2)
    const span = family === "air" ? h * [0.17, 0.62, 0.49, 0.67, 0.19][index] : horizontal ? h * 0.77 : w * 0.88

    if (!open) {
      block(w, h, d * 0.83, 0, y, d * 0.415, paint)
    }

    for (let slot = 0; slot < slots; slot++) {
      const offset = (slot - (slots - 1) / 2) * span / slots
      const x = horizontal ? 0 : offset
      const cy = horizontal ? y + offset - (family === "air" ? h * 0.12 : 0) : y

      if (family === "radiator" && index === 0) {
        block(1, 1, 1, x, cy, d * 0.49, paint, new THREE.CylinderGeometry(w * 0.042, w * 0.042, h * 0.85, 12))
      } else {
        block(horizontal ? w * (index === 4 ? 0.96 : 0.85) : span / slots * 0.52,
          horizontal ? span / slots * 0.48 : h * 0.80, d * (open ? 0.72 : 0.22), x, cy, d * (open ? 0.49 : 0.88), open ? paint : accent)
      }
    }

    if (family === "radiator" && (open || index === 4)) {
      for (const end of [-1, 1]) {
        block(w, h * 0.085, d, 0, y + end * h * 0.43, d / 2, paint)
      }
    }
  }

  return true
}

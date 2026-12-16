import * as THREE from "three"

import { STYLE_DETAILS, type ObjectStyle } from "@/lib/constants"
import { surface } from "../scene/look-3d"
import type { Block } from "./cabinet-3d"
import { across, atCorners, disk, knob, rod, rounded, trimLooks, type Size } from "./model-parts"

/*
 * What the trending products' constructions are built with, in every room: the drawing kit, shared parts and how a
 * design style changes a construction. Sizes are in metres, around the object's middle, its front towards +z.
 */

/** What a construction is drawn with: the object's size, its paint and the finishes added to it. */
export type Kit = Size & { block: Block; paint: THREE.Material; looks: ReturnType<typeof extraLooks> }

/** Draws one construction. */
export type Draw = (kit: Kit) => void

/** The finishes a construction adds to a product of a color. */
export function extraLooks(color: string) {
  return {
    ...trimLooks(color),
    linen: new THREE.MeshStandardMaterial({ color: "#F6F3ED", roughness: 0.95 }),
    throw: new THREE.MeshStandardMaterial({ color: "#C8B8A2", roughness: 0.98 }),
    cane: new THREE.MeshStandardMaterial({ color: "#D9C096", roughness: 0.92 }),
    brass: new THREE.MeshStandardMaterial({ color: "#C9A86A", metalness: 0.75, roughness: 0.28 }),
    sheer: new THREE.MeshStandardMaterial({ color: "#FBFAF6", roughness: 0.95, transparent: true, opacity: 0.55, depthWrite: false }),
    bulb: new THREE.MeshStandardMaterial({ color: "#FFF6DF", emissive: "#FFE9B0", emissiveIntensity: 0.9 }),
  }
}

/** A box with soft, padded edges. */
export function soft(k: Kit, w: number, h: number, d: number, x: number, y: number, z: number, look: THREE.Material = k.paint, radius = 0.04) {
  return rounded(k.block, w, h, d, x, y, z, radius, look)
}

/** An upright panel with an arched top, standing on `bottom`. */
export function arch(k: Kit, w: number, h: number, t: number, x: number, bottom: number, z: number, look: THREE.Material = k.paint) {
  const rise = Math.min(w / 2, h * 0.55)
  const outline = new THREE.Shape()

  outline.moveTo(-w / 2, 0)
  outline.lineTo(w / 2, 0)
  outline.lineTo(w / 2, h - rise)
  outline.absellipse(0, h - rise, w / 2, rise, 0, Math.PI, false, 0)
  outline.lineTo(-w / 2, 0)

  const geometry = new THREE.ExtrudeGeometry(outline, { depth: t, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -t / 2)

  return k.block(w, h, t, x, bottom, z, look, geometry)
}

/** Thin half-round reeds standing side by side on a front face. */
export function flutes(k: Kit, w: number, h: number, x: number, y: number, z: number, look: THREE.Material = k.paint) {
  const count = Math.max(4, Math.round(w / 0.035))
  const reed = w / count

  across(w, count, (at) => {
    k.block(reed, h, reed, x + at, y, z, look, new THREE.CylinderGeometry(reed / 2, reed / 2, h, 10))
  })
}

/** A curved upholstered wall: padded segments along an ellipse, from one angle to another (0 is the front). */
export function curve(k: Kit, rx: number, rz: number, from: number, to: number, bottom: number, height: number, t: number, look: THREE.Material = k.paint, middle = 0) {
  const count = 22
  const step = (to - from) / count

  for (let n = 0; n <= count; n++) {
    const angle = from + step * n
    const [x, z] = [Math.sin(angle) * rx, Math.cos(angle) * rz]
    const length = Math.hypot(Math.cos(angle) * rx, Math.sin(angle) * rz) * step * 1.35
    const part = rounded(k.block, Math.max(length, t * 0.6), height, t, x, bottom + height / 2, middle + z, t * 0.4, look)

    part.rotation.y = Math.atan2(Math.sin(angle) / rx, Math.cos(angle) / rz)
  }
}

/** An upright block with fully rounded ends, flat on top and underneath. */
export function stadium(k: Kit, w: number, h: number, d: number, bottom: number, look: THREE.Material = k.paint) {
  k.block(w - d, h, d, 0, bottom + h / 2, 0, look, new THREE.BoxGeometry(w - d, h, d))

  for (const side of [-1, 1]) {
    k.block(1, 1, 1, side * (w - d) / 2, bottom + h / 2, 0, look, new THREE.CylinderGeometry(d / 2, d / 2, h, 32))
  }
}

/** A mattress with a duvet, a throw over its foot and pillows at its head. */
export function bedding(k: Kit, w: number, d: number, x: number, z: number, base: number, thick = 0.22) {
  const top = base + thick
  const pillows = w > 1.2 ? 2 : 1

  soft(k, w, thick, d, x, base + thick / 2, z, k.looks.linen, 0.05)
  soft(k, w + 0.04, 0.07, d * 0.72, x, top + 0.02, z + d * 0.15, k.looks.linen, 0.03)
  soft(k, w + 0.06, 0.04, d * 0.22, x, top + 0.065, z + d * 0.36, k.looks.throw, 0.015)

  across(w * 0.94, pillows, (at) => {
    soft(k, (w * 0.82) / pillows, 0.14, 0.38, x + at, top + 0.07, z - d / 2 + 0.25, k.looks.linen, 0.065)
  })
}

/** A door or drawer front of cane webbing in a frame of the product's material. */
export function canePanel(k: Kit, w: number, h: number, x: number, y: number, z: number) {
  k.block(w, h, 0.02, x, y, z)
  k.block(w - 0.07, h - 0.07, 0.012, x, y, z + 0.012, k.looks.cane)
}

/** A cabinet on short legs or a plinth: its carcass, leaving the front to the caller. Returns where its front is. */
export function carcass(k: Kit, foot: number) {
  const { w, d, h } = k

  k.block(w * 0.9, foot, d * 0.82, 0, foot / 2, -0.02, k.looks.dark)
  k.block(w, h - foot, d - 0.03, 0, (h + foot) / 2, -0.015)

  return { front: d / 2 - 0.015, middle: (h + foot) / 2, height: h - foot }
}

/** A pole bed frame: four posts and the rails joining their tops. */
export function canopyFrame(k: Kit, post: number) {
  const { w, d, h } = k

  atCorners((side, end) => {
    k.block(post, h, post, side * (w / 2 - post / 2), h / 2, end * (d / 2 - post / 2))
  })

  for (const end of [-1, 1]) {
    k.block(w, post, post, 0, h - post / 2, end * (d / 2 - post / 2))
  }

  for (const side of [-1, 1]) {
    k.block(post, post, d, side * (w / 2 - post / 2), h - post / 2, 0)
  }
}

/** A metal bed's end: two posts with ball tops and bars between them, arched over when asked. */
export function railEnd(k: Kit, z: number, height: number, look: THREE.Material, arched: boolean) {
  const x = k.w / 2 - 0.025
  const top = height * (arched ? 0.78 : 0.94)

  for (const side of [-1, 1]) {
    rod(k.block, [side * x, 0, z], [side * x, top, z], 0.022, look)
    k.block(1, 1, 1, side * x, top + 0.035, z, look, new THREE.SphereGeometry(0.04, 16, 12))
  }

  for (const y of [0.34, top * 0.94]) {
    rod(k.block, [-x, y, z], [x, y, z], 0.015, look)
  }

  across(x * 2, 9, (at) => {
    rod(k.block, [at, 0.34, z], [at, top * 0.94, z], 0.009, look)
  })

  if (arched) {
    const hoop = new THREE.TorusGeometry(1, 0.015 / x, 8, 40, Math.PI).scale(x, height - top, x)

    k.block(1, 1, 1, 0, top, z, look, hoop)
  }
}

/** A metal bed in a finish: head and foot rails with the mattress between them. */
export function metalBed(k: Kit, look: THREE.Material, arched: boolean) {
  const { w, d, h } = k

  railEnd(k, -d / 2 + 0.03, h, look, arched)
  railEnd(k, d / 2 - 0.03, h * 0.66, look, arched)
  k.block(w - 0.08, 0.05, d - 0.1, 0, 0.32, 0, look)
  bedding(k, w - 0.1, d - 0.14, 0, 0, 0.345)
}

/** A daybed's frame: a back along its long side and an arm at each end. */
export function daybedFrame(k: Kit, base: number) {
  const { w, d, h } = k

  k.block(w, base, d, 0, base / 2, 0)
  soft(k, w, h - base, 0.09, 0, (h + base) / 2, -d / 2 + 0.045)

  for (const side of [-1, 1]) {
    soft(k, 0.09, (h - base) * 0.85, d, side * (w / 2 - 0.045), base + (h - base) * 0.425, 0)
  }
}

/** A murphy bed's cabinet front, closed: tall panels with a long pull. */
export function murphyFront(k: Kit, w: number, x: number) {
  const { d, h } = k

  k.block(w, h, d - 0.03, x, h / 2, -0.015)

  across(w - 0.04, 3, (at) => {
    k.block((w - 0.07) / 3, h - 0.12, 0.022, x + at, h / 2, d / 2 - 0.004)
  })

  k.block(w * 0.45, 0.02, 0.025, x, h * 0.52, d / 2 + 0.012, k.looks.brass)
}

/** A vanity's desk: a top with two drawers on slim legs. Returns the height of its top. */
export function vanityDesk(k: Kit) {
  const { w, d } = k
  const top = 0.76

  atCorners((side, end) => {
    rod(k.block, [side * (w / 2 - 0.04), 0, end * (d / 2 - 0.04)], [side * (w / 2 - 0.04), top - 0.15, end * (d / 2 - 0.04)], 0.016, k.looks.brass)
  })

  k.block(w, 0.15, d, 0, top - 0.075, 0)

  for (const side of [-1, 1]) {
    k.block(w * 0.46, 0.11, 0.015, side * w * 0.245, top - 0.075, d / 2 + 0.006)
    knob(k.block, 0.022, side * w * 0.245, top - 0.075, d / 2 + 0.012, k.looks.brass)
  }

  return top
}

/** A rail for clothes with a few garments on hangers. */
export function clothesRail(k: Kit, y: number, length: number) {
  const tones = [k.looks.linen, k.looks.throw, k.looks.dark, k.looks.cane]

  rod(k.block, [-length / 2, y, 0], [length / 2, y, 0], 0.013, k.paint)

  across(length * 0.7, 5, (x, n) => {
    soft(k, 0.035, Math.min(0.7, y * 0.5), k.d * 0.75, x, y - 0.06 - Math.min(0.7, y * 0.5) / 2, 0, tones[n % tones.length], 0.015)
  })
}

/** An armoire's body with two doors, each drawn by the caller in front of it. */
export function armoireBody(k: Kit, door: (w: number, h: number, x: number, y: number, z: number) => void) {
  const { front, middle, height } = carcass(k, 0.1)
  const span = k.w / 2

  for (const side of [-1, 1]) {
    door(span - 0.035, height - 0.08, side * span / 2, middle, front + 0.01)
    k.block(0.014, 0.2, 0.025, side * 0.045, middle, front + 0.035, k.looks.brass)
  }
}

/** A skirt of soft folds hanging to the floor around an ellipse. */
export function roundSkirt(k: Kit, w: number, d: number, top: number) {
  disk(k.block, w * 0.98, top, d * 0.98, 0, top / 2, 0, k.paint, 1.02)

  for (let n = 0; n < 28; n++) {
    const angle = (n * Math.PI) / 14

    k.block(1, 1, 1, Math.sin(angle) * w * 0.485, top / 2, Math.cos(angle) * d * 0.485, k.paint, new THREE.CylinderGeometry(0.025, 0.032, top, 8))
  }
}

/** A skirt of soft folds hanging to the floor around a rectangle. */
export function squareSkirt(k: Kit, top: number) {
  const { w, d } = k

  k.block(w - 0.03, top, d - 0.03, 0, top / 2, 0)

  across(w, Math.round(w / 0.07), (x) => {
    for (const end of [-1, 1]) {
      k.block(1, 1, 1, x, top / 2, end * (d / 2 - 0.02), k.paint, new THREE.CylinderGeometry(0.024, 0.032, top, 8))
    }
  })

  across(d, Math.round(d / 0.07), (z) => {
    for (const side of [-1, 1]) {
      k.block(1, 1, 1, side * (w / 2 - 0.02), top / 2, z, k.paint, new THREE.CylinderGeometry(0.024, 0.032, top, 8))
    }
  })
}

/** A standing mirror's back strut. */
export function strut(k: Kit) {
  rod(k.block, [0, 0.01, -k.d / 2], [0, k.h * 0.7, k.d / 2 - 0.05], 0.012, k.looks.dark)
}

/** A folding screen's three panels, set in a zigzag; each is drawn by the caller. */
export function screen(k: Kit, panel: (part: Kit) => void) {
  const span = k.w / 3
  const angle = Math.acos(0.96)

  across(k.w, 3, (x, n) => {
    const group = new THREE.Group()
    const block: Block = (bw, bh, bd, px, py, pz, look, geometry) => {
      const mesh = k.block(bw, bh, bd, px, py, pz, look, geometry)

      // The panel's group goes where its parts would have gone, and takes them.
      if (!group.parent) {
        mesh.parent?.add(group)
      }

      group.add(mesh)

      return mesh
    }

    panel({ ...k, block, w: span * 1.02 })
    group.position.x = x
    group.rotation.y = n % 2 ? -angle : angle
  })
}

/** The base a style raises a construction on in place of four feet: how much room it takes, in metres, and whether it is round. */
export type Plinth = (kit: Kit) => { w: number; d: number; round: boolean }

/** How tall each style's feet are, in metres, under a construction that stands flat on the floor. */
const feet: Partial<Record<ObjectStyle, number>> = {
  Modern: 0.06, MidCentury: 0.16, Scandinavian: 0.13, Traditional: 0.09, Industrial: 0.14,
  Farmhouse: 0.08, Coastal: 0.11, Glam: 0.12, Transitional: 0.075,
  Bohemian: 0.105, OrganicModern: 0.07, Japandi: 0.17, QuietLuxury: 0.10, ArtDeco: 0.135, NewHeritage: 0.115,
}

/**
 * What a construction is drawn with in a style: the style's finish on its legs, handles and frame, and the style's
 * feet under it when it would otherwise stand flat on the floor (or its plinth, when four feet would miss its base).
 */
export function styledKit(kit: Kit, whole: boolean, ownLegs: boolean, style: ObjectStyle | null | undefined, plinth?: Plinth): Kit {
  const details = style && STYLE_DETAILS[style]

  if (!details) {
    return kit
  }

  const trim = surface(details.trim, details.finish, null)
  const accents = new Set<THREE.Material>([kit.looks.brass, kit.looks.wood, kit.looks.dark, kit.looks.black, kit.looks.metal])
  const lift = whole || ownLegs ? 0 : Math.min(feet[style] ?? 0, kit.h * 0.25)
  const paint = whole ? trim : kit.paint
  const block: Block = (bw, bh, bd, x, y, z, look, geometry) => {
    const accent = !look || look === kit.paint ? whole : accents.has(look as THREE.Material)
    const mesh = kit.block(bw, bh, bd, x, y + lift, z, accent ? trim : look, geometry)

    if (accent && !whole && mesh.geometry instanceof THREE.CylinderGeometry) {
      mesh.scale.x *= details.profile
      mesh.scale.z *= details.profile
    }

    return mesh
  }

  if (lift && plinth) {
    const { w, d, round } = plinth(kit)

    const base = kit.block(round ? 1 : w, round ? 1 : lift, round ? 1 : d, 0, lift / 2, 0, trim, round ? new THREE.CylinderGeometry(w / 2, w / 2, lift, 32) : undefined)

    if (round) {
      base.scale.z *= d / w
    }
  } else if (lift) {
    const size = Math.min(0.045 * details.profile, kit.w / 6, kit.d / 6)
    const inset = Math.min(0.09, kit.w * 0.14, kit.d * 0.14)

    atCorners((side, end) => {
      kit.block(1, 1, 1, side * (kit.w / 2 - inset), lift / 2, end * (kit.d / 2 - inset), trim,
        new THREE.CylinderGeometry(size / 2, (size / 2) * details.taper, lift, 16))
    })
  }

  return { ...kit, block, paint, h: kit.h - lift }
}

import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { OBJECT_STYLE, BUILDER, STYLE_DETAILS } from "@/lib/constants"
import type { PlanItem } from "../types"
import { blockAdder, material } from "./blocks-3d"
import { type CabinetModelFittings } from "./cabinet-3d"
import { shade } from "../scene/floor-texture"
import { surface } from "../scene/look-3d"
import { type Behind } from "../room/worktop"

/** What `piece` draws: a standing object, or one piece of an L-shaped one. */
export type PieceItem = Pick<PlanItem, "label" | "shape" | "width" | "depth" | "height" | "color" | "form" | "worktop" | "sheen" | "material" | "style" | "decorations" | "productId" | "kitchen">

/**
 * How a piece of an L is drawn: `openRight` leaves out a sofa's right arm, `chaise` makes it a seat with one arm and
 * no back; `behind` is what a worktop's backsplash meets; `fittings`, how the room is fitted.
 */
export type PieceOptions = { openRight?: boolean; chaise?: boolean; behind?: Behind; fittings?: CabinetModelFittings }

/** Everything a shape's model is drawn with: the object, its sizes in metres, its looks and the block adders. */
export type PieceKit = ReturnType<typeof pieceKit>

/**
 * Sets up a piece's model: its group, its sizes in metres (`w` is the body's width, inside a waterfall island's end
 * slabs; `width` the whole), its paint and the style's darker trim, and the functions that add blocks to the group.
 * @param item - The object.
 * @param options - How a piece of an L is drawn.
 */
export function pieceKit(item: PieceItem, options: PieceOptions) {
  const [width, d, h] = [item.width / 100, item.depth / 100, Math.max(item.height, 1) / 100]
  const waterfall = !!item.worktop && h > BUILDER.scene.worktop.thickness
    && (item.style === OBJECT_STYLE.WaterfallIsland || BUILDER.waterfallWords.test(item.label))
  const endThickness = Math.min(BUILDER.scene.worktop.thickness, width * 0.20)
  // The stone end slabs own the outer faces. Inset the body to keep those faces clear of cabinet meshes.
  const w = waterfall ? width - 2 * endThickness : width
  const paint = surface(item.color, item.material, item.sheen)
  const style = item.style && STYLE_DETAILS[item.style]
  const darker = style ? surface(style.trim, style.finish, null) : material(shade(item.color, 0.78))
  const group = new THREE.Group()
  const bodyHeight = Math.max(0.01, item.worktop ? h - BUILDER.scene.worktop.thickness : h)

  /** Adds a block of the object, by its size and the position of its middle. */
  const block = blockAdder(group, paint)
  /** Adds a soft block, with rounded edges. */
  const soft = (bw: number, bh: number, bd: number, x: number, y: number, z: number, look: THREE.Material = paint) =>
    block(bw, bh, bd, x, y, z, look, new RoundedBoxGeometry(bw, bh, bd, 3, Math.min(bw, bh, bd) * 0.25))
  /** Adds a round piece, stretched to an ellipse when its sides differ. */
  const round = (bw: number, bh: number, bd: number, y: number, top = 0.5, bottom = 0.5, look: THREE.Material = paint) => {
    const mesh = block(1, 1, 1, 0, y, 0, look, new THREE.CylinderGeometry(top, bottom, 1, 32))

    mesh.scale.set(bw, bh, bd)

    return mesh
  }
  /** Adds a padded block whose corners are rounded by a given radius (a cushion's, a mattress's). */
  const padded = (bw: number, bh: number, bd: number, x: number, y: number, z: number, radius: number, look: THREE.Material = paint) =>
    block(bw, bh, bd, x, y, z, look, new RoundedBoxGeometry(bw, bh, bd, 4, Math.min(radius, bw / 2, bh / 2, bd / 2)))
  /** Adds four square legs narrowing towards the floor, `inset` in from the corners. */
  const taperedLegs = (legHeight: number, size: number, inset: number, look: THREE.Material = paint) => {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const leg = block(1, 1, 1, sx * (w / 2 - inset - size / 2), legHeight / 2, sz * (d / 2 - inset - size / 2), look,
        new THREE.CylinderGeometry(0.5 * Math.SQRT2, (style?.taper ?? 0.64) * 0.5 * Math.SQRT2, 1, 4))

      leg.rotation.y = Math.PI / 4
      leg.scale.set(size * (style?.profile ?? 1), legHeight, size * (style?.profile ?? 1))
    }
  }

  const dimensions = { w, d, h }

  return { item, options, group, width, w, d, h, bodyHeight, waterfall, paint, style, darker, block, soft, round, padded, taperedLegs, dimensions }
}

/** Draws one shape's model into its kit's group. */
export type PieceBuilder = (kit: PieceKit) => void

import * as THREE from "three"

import { BUILDER } from "@/lib/constants"
import type { PlanItem } from "./api"
import type { Block } from "./cabinet-3d"
import { atCorners, disk, drawPreset, rod, rounded, trimLooks } from "./model-parts"

type Size = { w: number; d: number; h: number }
type WallSize = Size & { bottom: number }
type Product = Pick<PlanItem, "label" | "style" | "color">
type Looks = {
  paint: THREE.Material; dark: THREE.Material; black: THREE.Material; white: THREE.Material; wood: THREE.Material
  metal: THREE.Material; clear: THREE.Material; coral: THREE.Material; blue: THREE.Material; yellow: THREE.Material; green: THREE.Material
}

/** The materials the kids' constructions share, for a product of a color. */
function looksFor(color: string, paint: THREE.Material): Looks {
  /** A matte painted finish. */
  const matte = (tone: string) => new THREE.MeshStandardMaterial({ color: tone, roughness: 0.8 })

  return {
    paint,
    ...trimLooks(color),
    wood: matte("#C49A6C"),
    metal: new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, metalness: 0.7, roughness: 0.3 }),
    clear: new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false }),
    coral: matte("#D9775F"),
    blue: matte("#6F93B4"),
    yellow: matte("#E3BC5C"),
    green: matte("#84A27C"),
  }
}

/** A flat shape standing against the wall, its middle at a point. */
function decal(block: Block, shape: THREE.Shape, x: number, y: number, z: number, look: THREE.Material) {
  return block(1, 1, 1, x, y, z, look, new THREE.ShapeGeometry(shape, 24))
}

/** A polygon through points around its middle. */
function polygon(points: [number, number][]) {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
}

/** A filled circle, or the upper half of a ring between two radii. */
function circle(radius: number, hole = 0) {
  const shape = new THREE.Shape()

  if (hole > 0) {
    shape.absarc(0, 0, radius, 0, Math.PI, false)
    shape.absarc(0, 0, hole, Math.PI, 0, true)
  } else {
    shape.absarc(0, 0, radius, 0, Math.PI * 2, false)
  }

  return shape
}

/** One mattress with its pillow, on a base board whose top is at `y`. */
function mattress(block: Block, w: number, d: number, y: number, looks: Looks) {
  rounded(block, w - 0.09, 0.12, d - 0.09, 0, y + 0.06, 0, 0.035, looks.white)
  rounded(block, (w - 0.09) * 0.94, 0.04, (d - 0.09) * 0.66, 0, y + 0.125, d * 0.13, 0.018, looks.blue)
  rounded(block, w * 0.6, 0.07, d * 0.16, 0, y + 0.15, -d * 0.33, 0.032, looks.white)
}

/** The bunk and loft beds: posts, sleeping decks, guard rails and the way up. */
function bunk(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const loft = /loft/i.test(item.label)
  const stairs = /stairs/i.test(item.label)
  const top = h * (loft ? 0.7 : 0.62)
  const decks = loft ? [top] : /triple/i.test(item.label) ? [0.14, h * 0.4, h * 0.67] : [0.18, top]
  const wide = stairs ? w * 0.78 : w
  const x = stairs ? -w * 0.11 : 0
  const frame = index === 3 ? looks.black : looks.paint
  const post = index === 3 ? 0.04 : 0.065
  const upright = index === 2 ? h * 0.82 : h
  /** A block of the bed itself, beside any stairs. */
  const bed: Block = (bw, bh, bd, px, py, pz, look, geometry) => block(bw, bh, bd, px + x, py, pz, look, geometry)

  atCorners((side, end) => {
    bed(post, upright, post, side * (wide - post) / 2, upright / 2, end * (d - post) / 2, frame)
  })

  for (const [n, y] of decks.entries()) {
    bed(wide - post, 0.07, d - post, 0, y, 0, frame)
    mattress(bed, wide, d, y + 0.035, looks)

    for (const end of [-1, 1]) {
      bed(wide - post, index === 1 ? 0.3 : 0.05, 0.03, 0, y + (index === 1 ? 0.18 : 0.3), end * (d - post) / 2, frame)
    }

    if (n > 0 || loft) {
      for (const side of [-1, 1]) {
        if (index === 1) {
          bed(0.025, 0.24, d * 0.72, side * (wide - post) / 2, y + 0.18, -d * 0.12, frame)
        } else {
          for (const rail of [0.18, 0.31]) {
            bed(0.025, 0.045, d - post, side * (wide - post) / 2, y + rail, 0, frame)
          }
        }
      }
    }
  }

  if (index === 2) {
    for (const end of [-1, 1]) {
      for (const side of [-1, 1]) {
        rod(bed, [side * (wide - post) / 2, upright, end * (d - post) / 2], [0, h, end * (d - post) / 2], post / 2, frame)
      }
    }
    rod(bed, [0, h, -(d - post) / 2], [0, h, (d - post) / 2], post / 2, frame)
  } else if (index === 4) {
    const drop = decks[decks.length - 1]

    for (const end of [-1, 1]) {
      for (let fold = 0; fold < 5; fold++) {
        rod(bed, [wide / 2 + 0.02, 0.03, end * (d / 2 - 0.05 - fold * 0.06)], [wide / 2 + 0.02, drop - 0.06, end * (d / 2 - 0.05 - fold * 0.06)], 0.036,
          looks.coral)
      }
    }
    rod(bed, [wide / 2 + 0.02, drop - 0.05, -d / 2], [wide / 2 + 0.02, drop - 0.05, d / 2], 0.012, looks.metal)
  }

  if (stairs) {
    const steps = 4
    const tread = d * 0.6 / steps

    for (let n = 0; n < steps; n++) {
      const rise = (top * (steps - n)) / steps
      const z = -d / 2 + tread * (n + 0.5)

      block(w * 0.22, rise, tread, w * 0.39, rise / 2, z, frame)
      block(0.012, 0.02, tread * 0.4, w / 2 + 0.006, rise - top / steps / 2, z, looks.metal)
    }
  } else {
    const lean = d * 0.2
    const rail = wide / 2 + (index === 4 ? 0.1 : 0.03)

    for (const z of [lean - 0.17, lean + 0.17]) {
      rod(bed, [rail, 0, z], [rail, top + 0.34, z], 0.018, frame)
    }
    for (let y = 0.25; y < top; y += 0.27) {
      rod(bed, [rail, y, lean - 0.17], [rail, y, lean + 0.17], 0.016, index === 3 ? looks.black : looks.wood)
    }
  }

  if (loft) {
    bed(wide * 0.85, 0.035, d * 0.32, 0, h * 0.38, -d * 0.31, looks.wood)
    bed(wide * 0.3, h * 0.36, 0.025, -wide * 0.25, h * 0.18, -d * 0.44, looks.wood)
    bed(0.025, h * 0.36, d * 0.3, wide * 0.38, h * 0.18, -d * 0.31, looks.wood)
  }
}

/** A crib, cot bed or cradle: its ends, railed sides, mattress and legs or rockers. */
function crib(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const rocking = index === 4
  const floor = rocking ? h * 0.2 : h * 0.14
  const base = h * 0.4
  const side = h - floor
  const rail = index === 2 ? h * 0.84 : h

  atCorners((across, end) => {
    block(0.045, rail - (rocking ? 0.07 : 0), 0.045, across * (w / 2 - 0.025), (rail + (rocking ? 0.07 : 0)) / 2, end * (d / 2 - 0.025), looks.paint)
  })
  block(w - 0.05, 0.05, d - 0.05, 0, base, 0, looks.paint)
  rounded(block, w - 0.1, 0.09, d - 0.1, 0, base + 0.07, 0, 0.03, looks.white)

  for (const end of [-1, 1]) {
    const z = end * (d / 2 - 0.025)

    if (index === 1) {
      block(w - 0.09, h - base, 0.025, 0, base + (h - base) / 2, z, looks.paint)
    } else if (index === 2) {
      const arch = new THREE.Shape()

      arch.moveTo(-w / 2, 0)
      arch.lineTo(w / 2, 0)
      arch.lineTo(w / 2, rail - floor)
      arch.quadraticCurveTo(0, h * 2 - rail - floor, -w / 2, rail - floor)
      block(1, 1, 1, 0, floor, z - 0.018, looks.paint, new THREE.ExtrudeGeometry(arch, { depth: 0.036, bevelEnabled: false }))
    } else {
      for (let n = 1; n < 5; n++) {
        rod(block, [-w / 2 + (w * n) / 5, base, z], [-w / 2 + (w * n) / 5, h - 0.03, z], 0.011, looks.paint)
      }
      block(w - 0.05, 0.04, 0.035, 0, h - 0.02, z, looks.paint)
    }
  }

  for (const across of [-1, 1]) {
    const x = across * (w / 2 - 0.025)

    block(0.035, 0.04, d - 0.05, x, rail - 0.02, 0, looks.paint)
    block(0.03, 0.035, d - 0.05, x, base, 0, looks.paint)

    if (index === 3) {
      block(0.008, h - base - 0.05, d - 0.1, x, base + (h - base) / 2, 0, looks.clear).castShadow = false
    } else {
      const bars = Math.round(d / 0.1)

      for (let n = 1; n < bars; n++) {
        rod(block, [x, base, -d / 2 + (d * n) / bars], [x, rail - 0.03, -d / 2 + (d * n) / bars], 0.011, looks.paint)
      }
    }
  }

  if (rocking) {
    for (const end of [-1, 1]) {
      const runner = block(1, 1, 1, 0, w * 0.75, end * (d / 2 - 0.05), looks.wood, new THREE.TorusGeometry(w * 0.74, 0.022, 8, 40, Math.PI * 0.46))

      runner.rotation.z = -Math.PI * 0.73
    }
  } else if (side < 0.5) {
    block(w, 0.04, d, 0, floor, 0, looks.paint)
  }
}

/** A toy chest: its box and lid in the chosen construction. */
function chest(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const lid = index === 3 ? h * 0.2 : 0.04
  const body = h - lid
  const front = d / 2

  if (index === 4) {
    for (const side of [-1, 1]) {
      block(0.025, h, d, side * (w - 0.025) / 2, h / 2, 0, looks.paint)
    }
    block(w - 0.05, 0.025, d, 0, 0.05, 0, looks.paint)
    block(w - 0.05, h - 0.06, 0.02, 0, h / 2, -d / 2 + 0.01, looks.paint)
    block(w - 0.05, h * 0.45, 0.025, 0, h * 0.28, front - 0.013, looks.paint)
    block(w * 0.03, h * 0.45, d - 0.05, 0, h * 0.28, 0, looks.dark)

    return
  }

  rounded(block, w, body, d, 0, body / 2, 0, index === 1 ? 0.05 : 0.012, looks.paint)

  if (index === 3) {
    rounded(block, w, lid, d, 0, body + lid / 2, 0, lid * 0.42, looks.blue)
  } else {
    rounded(block, w + 0.03, lid, d + 0.02, 0, body + lid / 2, 0, 0.012, index === 1 ? looks.paint : looks.wood)
  }

  if (index === 1) {
    for (const side of [-1, 1]) {
      rounded(block, w * 0.2, 0.05, 0.012, side * w * 0.22, body * 0.76, front, 0.024, looks.black)
    }
  } else if (index === 2) {
    for (const side of [-1, 1]) {
      block(w * 0.4, body * 0.66, 0.012, side * w * 0.23, body * 0.5, front + 0.004, looks.dark)
      block(w * 0.34, body * 0.52, 0.016, side * w * 0.23, body * 0.5, front + 0.006, looks.paint)
    }
  } else {
    block(w * 0.18, 0.03, 0.025, 0, body * 0.78, front + 0.012, looks.metal)
  }
}

/** A toy storage unit: coloured bins, doors, drawers or open cubbies. */
function toyUnit(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const board = 0.025
  const tones = [looks.coral, looks.blue, looks.yellow, looks.green]
  const columns = 3
  const rows = 3
  const [cw, ch] = [(w - board) / columns, (h - 0.05 - board) / rows]

  if (index === 1) {
    for (const side of [-1, 1]) {
      block(board, h, d, side * (w - board) / 2, h / 2, 0, looks.paint)
    }
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns + 1; column++) {
        const bin = rounded(block, (w - 0.05) / 4 - 0.015, h * 0.2, d * 0.85, -w / 2 + 0.025 + ((w - 0.05) * (column + 0.5)) / 4,
          h * (0.17 + row * 0.31), d * (0.12 - row * 0.1), 0.02, tones[(row + column) % 4])

        bin.rotation.x = 0.32
      }
    }
    block(w - board, board, d * 0.5, 0, h - board / 2, -d * 0.25, looks.paint)

    return
  }

  block(w, board, d, 0, h - board / 2, 0, looks.paint)
  block(w, board, d, 0, 0.06, 0, looks.paint)
  block(w - board, h - 0.07, 0.012, 0, h / 2 + 0.02, -d / 2 + 0.006, looks.paint)

  for (let column = 0; column <= columns; column++) {
    block(board, h, d, -w / 2 + board / 2 + cw * column, h / 2, 0, looks.paint)
  }

  for (let row = 0; row < rows; row++) {
    const y = 0.06 + ch * row

    if (row > 0) {
      block(w - board, board, d, 0, y, 0, looks.paint)
    }

    for (let column = 0; column < columns; column++) {
      const x = -w / 2 + board / 2 + cw * (column + 0.5)
      const tone = tones[(row * 2 + column) % 4]

      if (index === 0) {
        rounded(block, cw - 0.05, ch * 0.72, d * 0.9, x, y + ch * 0.4, d * 0.07, 0.015, tone)
        rounded(block, cw * 0.3, 0.025, 0.01, x, y + ch * 0.62, d * 0.52, 0.01, looks.white)
      } else if (index === 2 && row < 2) {
        block(cw - 0.035, ch - 0.035, 0.018, x, y + ch / 2, d / 2 - 0.006, column === 1 ? looks.white : looks.paint)
        disk(block, 0.035, 0.02, 0.035, x + cw * 0.3, y + ch / 2, d / 2 + 0.01, looks.wood).rotation.x = Math.PI / 2
      } else if (index === 3) {
        block(cw - 0.035, ch - 0.035, 0.018, x, y + ch / 2, d / 2 - 0.006, tone)
        block(cw * 0.35, 0.02, 0.02, x, y + ch * 0.68, d / 2 + 0.01, looks.white)
      }
    }
  }
}

/** A beanbag: a slouched sack in the chosen cut. */
function beanbag(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const lounger = /lounger/i.test(item.label)
  /** A soft ball stretched to a size. */
  const sack = (sw: number, sh: number, sd: number, y: number, z: number, look: THREE.Material) => {
    const mesh = block(1, 1, 1, 0, y, z, look, new THREE.SphereGeometry(0.5, 32, 20))

    mesh.scale.set(sw, sh, sd)

    return mesh
  }

  if (index === 0) {
    sack(w, h * 0.72, d, h * 0.33, 0, looks.paint)
    sack(w * 0.62, h * 0.75, d * (lounger ? 0.35 : 0.62), h * 0.62, -d * (lounger ? 0.26 : 0.1), looks.paint)
    disk(block, w * 0.1, 0.03, w * 0.1, 0, h * 0.99, -d * (lounger ? 0.26 : 0.1), looks.dark)
  } else if (index === 1) {
    sack(w, h * 1.1, d, h * 0.5, 0, looks.paint)
    disk(block, w * 0.16, 0.025, d * 0.16, 0, h * 1.04, 0, looks.dark)
  } else if (index === 2) {
    rounded(block, w, h * 0.45, d, 0, h * 0.225, 0, h * 0.2, looks.paint)
    rounded(block, w * 0.9, h * 0.72, d * (lounger ? 0.2 : 0.34), 0, h * 0.64, -d * (lounger ? 0.38 : 0.32), h * 0.16, looks.paint)

    for (const side of [-1, 1]) {
      rounded(block, w * 0.18, h * 0.3, d * 0.62, side * w * 0.4, h * 0.52, d * 0.05, h * 0.13, looks.paint)
    }
  } else if (index === 3) {
    rounded(block, w * 0.94, h, d * 0.94, 0, h / 2, 0, h * 0.16, looks.paint)
    const [across, deep, bend] = [w * 0.47, d * 0.47, h * 0.16]

    for (const y of [h * 0.18, h * 0.82]) {
      for (const side of [-1, 1]) {
        rod(block, [bend - across, y, side * deep], [across - bend, y, side * deep], 0.007, looks.dark)
        rod(block, [side * across, y, bend - deep], [side * across, y, deep - bend], 0.007, looks.dark)
      }
    }
  } else {
    const tones = [looks.paint, looks.white]

    for (let slice = 0; slice < 8; slice++) {
      const mesh = block(1, 1, 1, 0, h / 2, 0, tones[slice % 2], new THREE.SphereGeometry(0.5, 8, 18, (slice * Math.PI) / 4, Math.PI / 4))

      mesh.scale.set(w, h, d)
    }
    disk(block, w * 0.2, 0.025, d * 0.2, 0, h * 0.99, 0, looks.dark)
  }
}

/** A little chair at a play table, facing it from one side. */
function littleChair(block: Block, x: number, size: number, seat: number, side: number, looks: Looks) {
  atCorners((across, end) => {
    // The two back legs run on up into the backrest, so the chair reads as one from any side.
    const leg = across === side ? seat * 1.2 : seat

    block(0.03, leg, 0.03, x + across * size * 0.39, leg / 2, end * size * 0.39, looks.wood)
  })
  rounded(block, size, 0.03, size, x, seat, 0, 0.01, looks.paint)
  rounded(block, 0.03, seat * 0.7, size, x + side * (size / 2 - 0.015), seat * 1.5, 0, 0.012, looks.paint)
}

/** A play table, with its two little chairs unless it is an activity table. */
function playTable(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const round = /round/i.test(item.label)
  const chairs = !/activity/i.test(item.label)
  const wide = chairs ? w * 0.62 : w
  const deep = round ? wide : d
  const top = 0.035
  /** The table top, round or with eased corners. */
  const board = (y: number, thickness: number, look: THREE.Material) => {
    if (round) {
      disk(block, wide, thickness, deep, 0, y, 0, look)
    } else {
      rounded(block, wide, thickness, deep, 0, y, 0, 0.015, look)
    }
  }

  board(h - top / 2, top, looks.paint)

  if (index === 3) {
    disk(block, wide * 0.16, h - top, deep * 0.16, 0, (h - top) / 2, 0, looks.wood)
    disk(block, wide * 0.55, 0.03, deep * 0.55, 0, 0.015, 0, looks.wood)
  } else if (index === 1) {
    for (const side of [-1, 1]) {
      rounded(block, 0.035, h - top, deep * 0.74, side * wide * 0.34, (h - top) / 2, 0, 0.015, looks.paint)
    }
    block(wide * 0.68, h * 0.14, 0.025, 0, h * 0.35, 0, looks.paint)
  } else {
    atCorners((across, end) => {
      const reach = round ? 0.3 : 0.4

      rod(block, [across * wide * reach, h - top, end * deep * reach], [across * wide * (reach + 0.04), 0, end * deep * (reach + 0.04)], 0.025, looks.wood)
    })
  }

  if (index === 2) {
    block(wide * 0.6, h * 0.17, deep * 0.66, 0, h - top - h * 0.085, 0, looks.paint)
    block(wide * 0.55, h * 0.13, 0.016, 0, h - top - h * 0.088, deep * 0.34, looks.blue)
    disk(block, 0.035, 0.025, 0.035, 0, h - top - h * 0.088, deep * 0.36, looks.wood).rotation.x = Math.PI / 2
  } else if (index === 4) {
    if (round) {
      const rim = block(1, 1, 1, 0, h + 0.012, 0, looks.wood, new THREE.TorusGeometry(wide / 2 - 0.012, 0.016, 10, 48))

      rim.rotation.x = Math.PI / 2
    } else {
      for (const side of [-1, 1]) {
        block(0.025, 0.05, deep, side * (wide / 2 - 0.0125), h + 0.025, 0, looks.wood)
        block(wide - 0.05, 0.05, 0.025, 0, h + 0.025, side * (deep / 2 - 0.0125), looks.wood)
      }
    }
  }

  if (chairs) {
    for (const side of [-1, 1]) {
      littleChair(block, side * w * 0.4, w * 0.2, h * 0.58, side, looks)
    }
  }
}

/** The fabric and trimmings of a play teepee, house or castle. */
function tent(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const house = /house/i.test(item.label)
  const castle = /castle/i.test(item.label)
  const teepee = !house && !castle
  const wall = h * (house ? 0.62 : 0.68)
  const front = teepee ? w * 0.36 : d / 2

  if (teepee) {
    const cone = block(1, 1, 1, 0, h * 0.42, 0, looks.paint, new THREE.ConeGeometry(0.5 * Math.SQRT2, 1, 4))

    cone.rotation.y = Math.PI / 4
    cone.scale.set(w * 0.92, h * 0.84, d * 0.92)

    atCorners((across, end) => {
      rod(block, [across * w * 0.47, 0, end * d * 0.47], [-across * w * 0.07, h, -end * d * 0.07], 0.016, looks.wood)
    })
  } else {
    block(w * 0.9, wall, d * 0.9, 0, wall / 2, 0, looks.paint)

    if (house) {
      const roof = polygon([[-w / 2, 0], [w / 2, 0], [0, h - wall]])

      block(1, 1, 1, 0, wall, -d * 0.48, looks.coral, new THREE.ExtrudeGeometry(roof, { depth: d * 0.96, bevelEnabled: false }))
    } else {
      atCorners((across, end) => {
        disk(block, w * 0.2, h * 0.8, d * 0.2, across * w * 0.42, h * 0.4, end * d * 0.42, looks.paint)
        disk(block, w * 0.25, h * 0.2, d * 0.25, across * w * 0.42, h * 0.9, end * d * 0.42, looks.blue, 0.02)
      })
      for (let n = -2; n <= 2; n++) {
        block(w * 0.09, h * 0.08, 0.04, n * w * 0.14, wall + h * 0.04, d * 0.43, looks.paint)
      }
    }
  }

  const slope = teepee ? -Math.atan2(w * 0.46, h * 0.84) : 0
  const tall = teepee ? h * 0.42 : wall * 0.66
  /** The depth of the front face at a height. */
  const face = (y: number) => (teepee ? w * 0.46 * (1 - y / (h * 0.84)) + 0.012 : front * 0.9 + 0.012)
  const door = polygon([[-w * 0.16, 0], [w * 0.16, 0], [w * (teepee ? 0.02 : 0.16), tall], [-w * (teepee ? 0.02 : 0.16), tall]])

  decal(block, door, 0, 0.01, face(0), looks.dark).rotation.x = slope

  if (index === 1) {
    for (const n of [-3, -2, 2, 3]) {
      const x = n * w * (teepee ? 0.062 : 0.115)

      if (teepee) {
        rod(block, [x * 1.5, 0.02, face(0.02)], [x * 0.15, h * 0.78, face(h * 0.78)], 0.016, looks.blue)
      } else {
        block(w * 0.05, wall, 0.008, x, wall / 2, face(0), looks.blue)
      }
    }
  } else if (index === 2) {
    const y = teepee ? h * 0.48 : wall * 0.96
    const half = teepee ? w * 0.19 : w * 0.45
    const scallops = teepee ? 4 : 7

    for (let n = 0; n < scallops; n++) {
      decal(block, circle(half / scallops, 0.001), -half + (half * 2 * (n + 0.5)) / scallops, y, face(y) + 0.02, looks.coral).rotation.z = Math.PI
    }
    block(half * 2, 0.025, 0.008, 0, y + 0.012, face(y) + 0.02, looks.coral)
  } else if (index === 3) {
    const y = teepee ? h * 0.55 : wall * 0.62

    for (const x of teepee ? [0] : [-w * 0.3, w * 0.3]) {
      const size = w * (teepee ? 0.07 : 0.09)

      decal(block, circle(size), x, y, face(y) + 0.014, looks.wood).rotation.x = slope
      decal(block, circle(size * 0.75), x, y, face(y) + 0.018, looks.dark).rotation.x = slope
    }
  } else if (index === 4) {
    const y = teepee ? h : house ? h : wall + h * 0.1

    for (const [x, up, tone] of [[-0.05, 0.02, looks.coral], [0.05, 0.03, looks.yellow], [0, 0.07, looks.blue]] as const) {
      block(1, 1, 1, x, y + up, teepee || house ? 0 : front * 0.9, tone, new THREE.SphereGeometry(0.055, 16, 12))
    }
    for (const side of [-1, 1]) {
      block(1, 1, 1, side * w * 0.19, 0.05, face(0.05) + 0.02, looks.coral, new THREE.SphereGeometry(0.05, 14, 10))
    }
  }
}

/** A front-facing bookshelf: stepped ledges or slings, with bins or a house top. */
function frontShelf(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const base = index === 2 ? h * 0.34 : 0.07
  const tiers = index === 2 ? 2 : 3
  const side = index === 3 ? h * 0.76 : h
  const each = (side - base) / tiers

  for (const across of [-1, 1]) {
    const x = across * (w - 0.025) / 2

    if (index === 4) {
      rod(block, [x, 0, d / 2 - 0.02], [x, h, -d / 2 + 0.05], 0.018, looks.wood)
      rod(block, [x, 0, -d / 2 + 0.02], [x, h, -d / 2 + 0.05], 0.018, looks.wood)
    } else {
      rounded(block, 0.025, side, d, x, side / 2, 0, 0.012, looks.paint)
    }
  }

  for (let tier = 0; tier < tiers; tier++) {
    const y = base + each * tier
    const z = d / 2 - 0.04 - (d - 0.08) * (tier / tiers)

    if (index === 1) {
      rod(block, [-w / 2 + 0.02, y + each * 0.42, z + 0.02], [w / 2 - 0.02, y + each * 0.42, z + 0.02], 0.014, looks.wood)
      block(w - 0.06, each * 0.42, 0.008, 0, y + each * 0.2, z + 0.025, looks.coral)
      block(w - 0.06, 0.01, 0.09, 0, y, z - 0.02, looks.coral)
    } else {
      block(w - 0.04, 0.025, 0.1, 0, y, z - 0.02, looks.paint)
      block(w - 0.04, 0.06, 0.016, 0, y + 0.03, z + 0.035, looks.paint)
    }
  }

  if (index === 2) {
    for (const across of [-1, 1]) {
      rounded(block, w * 0.44, base * 0.8, d * 0.9, across * w * 0.235, base * 0.42, 0, 0.02, across < 0 ? looks.blue : looks.yellow)
    }
    block(w - 0.04, 0.025, d, 0, base - 0.02, 0, looks.paint)
  } else if (index === 3) {
    for (const across of [-1, 1]) {
      rod(block, [across * (w / 2 - 0.012), side, d * 0.3], [0, h, d * 0.3], 0.02, looks.paint)
      rod(block, [across * (w / 2 - 0.012), side, -d * 0.4], [0, h, -d * 0.4], 0.02, looks.paint)
    }
    rod(block, [0, h, -d * 0.4], [0, h, d * 0.3], 0.02, looks.paint)
  }
}

/** A cube shelf: a three by three grid holding baskets, bins or doors. */
function cubeShelf(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const board = 0.025
  const base = index === 4 ? h * 0.12 : 0
  const [cw, ch] = [(w - board) / 3, (h - base - board) / 3]
  const tones = [looks.coral, looks.blue, looks.yellow, looks.green]

  for (let n = 0; n <= 3; n++) {
    block(board, h - base, d, -w / 2 + board / 2 + cw * n, base + (h - base) / 2, 0, looks.paint)
    block(w, board, d, 0, base + board / 2 + ch * n, 0, looks.paint)
  }

  if (index === 4) {
    atCorners((across, end) => {
      rod(block, [across * (w / 2 - 0.08), base, end * (d / 2 - 0.06)], [across * (w / 2 - 0.03), 0, end * (d / 2 - 0.03)], 0.022, looks.wood)
    })
  }

  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      const x = -w / 2 + board / 2 + cw * (column + 0.5)
      const y = base + board / 2 + ch * (row + 0.5)
      const filled = (row + column) % 2 === 0

      if (index === 3 && row === 0) {
        block(cw - 0.035, ch - 0.035, 0.018, x, y, d / 2 - 0.006, looks.white)
        disk(block, 0.035, 0.02, 0.035, x, y + ch * 0.28, d / 2 + 0.01, looks.wood).rotation.x = Math.PI / 2
      } else if (index === 2 ? row === 0 : filled || (index === 1 && row === 0)) {
        const tone = index === 1 ? looks.wood : tones[(row * 3 + column) % 4]

        rounded(block, cw - 0.06, ch * 0.76, d * 0.86, x, y - ch * 0.09, d * 0.06, 0.025, tone)
        rounded(block, cw * 0.3, 0.03, 0.012, x, y + ch * 0.18, d * 0.5, 0.012, looks.dark)

        if (index === 1) {
          for (let weave = 0; weave < 4; weave++) {
            block(cw - 0.065, 0.006, 0.006, x, y - ch * (0.36 - weave * 0.13), d * 0.49, looks.dark)
          }
        }
      }
    }
  }
}

/** A tree-shaped bookshelf: a trunk carrying shelves as its branches. */
function treeShelf(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const trunk = w * 0.1
  const levels = 4

  block(trunk, h * (index === 2 ? 0.98 : 0.9), d * 0.6, 0, h * (index === 2 ? 0.49 : 0.45), -d * 0.15, looks.paint)

  if (index === 4) {
    disk(block, w * 0.44, h * 0.16, d, 0, h * 0.08, 0, looks.coral, 1.25)
  } else {
    rounded(block, w * 0.5, 0.04, d, 0, 0.02, 0, 0.012, looks.paint)
  }

  for (let level = 0; level < levels; level++) {
    const y = h * (0.24 + level * 0.2)
    const reach = (w / 2) * (index === 2 ? 1 - level * 0.2 : 1 - (level % 2) * 0.12)

    if (index === 2) {
      block(reach * 2, 0.025, d, 0, y, 0, looks.paint)

      for (const across of [-1, 1]) {
        rod(block, [across * reach, y, 0], [across * reach * 0.62, y + h * 0.18, 0], 0.014, looks.paint)
      }
    } else {
      for (const across of index === 1 ? [level % 2 ? -1 : 1] : [-1, 1]) {
        const x = across * (reach * 0.52 + trunk * 0.3)

        if (index === 0) {
          rod(block, [0, y - h * 0.08, 0], [across * reach, y + h * 0.02, 0], 0.022, looks.paint)
          block(reach * 0.55, 0.025, d, across * reach * 0.68, y + h * 0.03, 0, looks.paint)
        } else {
          block(reach, 0.025, d, x, y, 0, looks.paint)
          if (index === 3) {
            block(0.022, h * 0.1, d, across * (reach + trunk * 0.3), y + h * 0.05, 0, looks.paint)
          }
        }
      }
    }
  }

  if (index !== 2) {
    for (const [x, y] of [[0, 0.95], [-0.12, 0.9], [0.12, 0.9]]) {
      disk(block, w * 0.2, 0.025, h * 0.1, w * x, h * y, d * 0.1, looks.green).rotation.x = Math.PI / 2
    }
  }
}

/** Playful wall stickers: shapes applied straight to the wall. */
function stickers(block: Block, { w, h, bottom }: WallSize, index: number, looks: Looks) {
  const z = 0.008
  const y = bottom + h / 2
  const tones = [looks.coral, looks.blue, looks.yellow, looks.green]

  if (index === 1) {
    for (const [n, tone] of [looks.coral, looks.yellow, looks.green, looks.blue].entries()) {
      const radius = Math.min(w / 2, h * 0.9) - n * h * 0.11

      decal(block, circle(radius, radius - h * 0.09), 0, bottom + h * 0.08, z, tone)
    }

    return
  }

  const places = [[-0.38, 0.22], [-0.1, 0.32], [0.24, 0.18], [0.4, -0.2], [0.08, -0.08], [-0.26, -0.24], [0.2, -0.32]]

  for (const [n, [px, py]] of places.entries()) {
    const [x, at] = [w * px, y + h * py]
    const size = h * (n % 2 ? 0.09 : 0.12)

    if (index === 0) {
      const star = Array.from({ length: 10 }, (_, p): [number, number] => {
        const angle = (p * Math.PI) / 5 + Math.PI / 2
        const radius = size * (p % 2 ? 0.45 : 1)

        return [Math.cos(angle) * radius, Math.sin(angle) * radius]
      })

      decal(block, polygon(star), x, at, z, n % 2 ? looks.yellow : looks.paint)
    } else if (index === 2) {
      decal(block, circle(size), x, at, z, tones[n % 4])
      decal(block, polygon([[-size * 0.03, -size], [size * 0.03, -size], [size * 0.2, -size * 2.3], [size * 0.14, -size * 2.3]]), x, at, z, looks.black)
    } else if (index === 3) {
      for (const [cx, cy, r] of [[-0.8, 0, 0.7], [0, 0.35, 1], [0.85, 0, 0.7], [0, -0.1, 0.8]]) {
        decal(block, circle(size * r), x + cx * size, at + cy * size, z + r * 0.001, looks.blue)
      }
    } else {
      decal(block, circle(size * 0.8), x, at, z, tones[n % 4])
      decal(block, circle(size * 0.5), x + w * 0.09, at - h * 0.12, z, n % 2 ? looks.paint : tones[(n + 2) % 4])
    }
  }
}

/** A growth chart: a tall measuring board with its marks, in a playful shape. */
function chart(block: Block, { w, h, bottom }: WallSize, index: number, looks: Looks) {
  const depth = 0.02
  const front = depth + 0.003
  const wide = w * (index === 2 ? 0.55 : index === 3 ? 0.45 : 0.75)
  const tall = h * (index === 0 ? 1 : 0.86)

  rounded(block, wide, tall, depth, 0, bottom + tall / 2, depth / 2, index === 0 ? 0.008 : 0.01, index === 2 ? looks.yellow : looks.paint)

  for (let n = 1; n < 20; n++) {
    block(wide * (n % 5 === 0 ? 0.55 : 0.28), 0.007, 0.004, -wide / 2 + wide * (n % 5 === 0 ? 0.3 : 0.17), bottom + (tall * n) / 20, front, looks.black)
  }

  if (index === 1) {
    decal(block, polygon([[-w / 2, 0], [w / 2, 0], [0, h - tall]]), 0, bottom + tall, front, looks.coral)
    decal(block, polygon([[-w / 2, 0], [0, h * 0.05], [w / 2, 0], [0, h * 0.09]]), 0, bottom, front, looks.coral)
  } else if (index === 2) {
    rounded(block, w, h * 0.1, depth, w * 0.1, bottom + h * 0.92, depth / 2, h * 0.045, looks.yellow)

    for (const across of [-0.1, 0.2]) {
      rod(block, [w * across, bottom + h * 0.96, depth / 2], [w * across, bottom + h, depth / 2], 0.012, looks.wood)
    }
    for (let n = 0; n < 7; n++) {
      decal(block, circle(w * 0.07), w * (n % 2 ? 0.1 : 0.16), bottom + h * (0.1 + n * 0.11), front + 0.001, looks.wood)
    }
    decal(block, circle(w * 0.045), w * 0.26, bottom + h * 0.94, front + 0.001, looks.black)
  } else if (index === 3) {
    for (const [x, y, r] of [[0, 0.9, 0.5], [-0.28, 0.84, 0.32], [0.28, 0.84, 0.32]]) {
      decal(block, circle(w * r), w * x, bottom + h * y, front + r * 0.002, looks.green)
    }
  } else if (index === 4) {
    decal(block, polygon([[-wide / 2, 0], [wide / 2, 0], [0, h - tall]]), 0, bottom + tall, front, looks.coral)
    decal(block, circle(w * 0.14), 0, bottom + tall * 0.86, front + 0.002, looks.blue)

    for (const across of [-1, 1]) {
      decal(block, polygon([[0, 0], [across * w * 0.14, 0], [0, h * 0.16]]), across * wide / 2, bottom, front, looks.coral)
    }
  }
}

/** A wall mural: a painted scene across its whole area. */
function mural(block: Block, { w, h, bottom }: WallSize, index: number, looks: Looks) {
  const z = 0.008
  const sky = index === 2 ? looks.dark : looks.paint

  block(w, h, 0.006, 0, bottom + h / 2, 0.003, sky)

  if (index === 0) {
    decal(block, circle(h * 0.11), w * 0.3, bottom + h * 0.74, z, looks.yellow)

    for (const [n, [x, wide, tall]] of [[-0.24, 0.52, 0.72], [0.18, 0.62, 0.55], [-0.02, 0.4, 0.4]].entries()) {
      const peak = polygon([[-w * wide / 2, 0], [w * wide / 2, 0], [0, h * tall]])

      decal(block, peak, w * x, bottom, z + n * 0.002, [looks.blue, looks.green, looks.wood][n])
    }
  } else if (index === 1) {
    for (let n = 0; n < 9; n++) {
      const tall = h * (0.4 + 0.18 * ((n * 2) % 3))
      const x = -w / 2 + (w * (n + 0.5)) / 9

      block(w * 0.012, tall * 0.2, 0.002, x, bottom + tall * 0.1, z, looks.wood)
      decal(block, polygon([[-w * 0.06, 0], [w * 0.06, 0], [0, tall * 0.85]]), x, bottom + tall * 0.15, z + (n % 2) * 0.002, n % 2 ? looks.green : looks.blue)
    }
  } else if (index === 2) {
    decal(block, circle(h * 0.16), -w * 0.26, bottom + h * 0.6, z, looks.coral)
    decal(block, circle(h * 0.07), w * 0.32, bottom + h * 0.28, z, looks.yellow)

    for (let n = 0; n < 24; n++) {
      decal(block, circle(h * (n % 3 ? 0.008 : 0.016)), w * (((n * 37) % 97) / 97 - 0.5) * 0.94, bottom + h * (0.08 + ((n * 53) % 89) / 100), z, looks.white)
    }
    const rocket = polygon([[-h * 0.06, 0], [h * 0.06, 0], [h * 0.06, h * 0.22], [0, h * 0.34], [-h * 0.06, h * 0.22]])

    decal(block, rocket, w * 0.08, bottom + h * 0.4, z + 0.002, looks.white).rotation.z = -0.5
  } else if (index === 3) {
    for (const [n, tone] of [looks.coral, looks.yellow, looks.green, looks.blue].entries()) {
      const radius = Math.min(w * 0.44, h * 0.82) - n * h * 0.1

      decal(block, circle(radius, radius - h * 0.1), 0, bottom + h * 0.1, z, tone)
    }
    for (const x of [-0.34, 0.34]) {
      for (const [cx, r] of [[-0.07, 0.09], [0, 0.13], [0.07, 0.09]]) {
        decal(block, circle(h * r), w * (x + cx * 0.6), bottom + h * 0.14, z + 0.003, looks.white)
      }
    }
  } else {
    for (const [row, tone] of [looks.blue, looks.green, looks.blue].entries()) {
      const level = h * (0.46 - row * 0.15)
      const wave = new THREE.Shape()

      wave.moveTo(-w / 2, 0)
      wave.lineTo(-w / 2, level)

      for (let n = 0; n < 5; n++) {
        wave.quadraticCurveTo(-w / 2 + (w * (n + 0.5)) / 5, level + h * 0.14 * (row % 2 ? -1 : 1), -w / 2 + (w * (n + 1)) / 5, level)
      }
      wave.lineTo(w / 2, 0)
      decal(block, wave, 0, bottom, z + row * 0.002, tone)
    }
    decal(block, circle(h * 0.1), -w * 0.28, bottom + h * 0.75, z, looks.yellow)
  }
}

/** Models the kids' room's beds, play furniture and shelves in their chosen construction. */
export function kidsFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const looks = looksFor(item.color, paint)

  return drawPreset(item, {
    kidsBunk: (index) => bunk(block, item, size, index, looks),
    kidsCrib: (index) => crib(block, size, index, looks),
    kidsChest: (index) => chest(block, size, index, looks),
    kidsToyUnit: (index) => toyUnit(block, size, index, looks),
    kidsBeanbag: (index) => beanbag(block, item, size, index, looks),
    kidsPlayTable: (index) => playTable(block, item, size, index, looks),
    kidsTent: (index) => tent(block, item, size, index, looks),
    kidsFrontShelf: (index) => frontShelf(block, size, index, looks),
    kidsCubeShelf: (index) => cubeShelf(block, size, index, looks),
    kidsTreeShelf: (index) => treeShelf(block, size, index, looks),
  })
}

/** Models the kids' room's wall stickers, growth chart and mural in their chosen design. */
export function kidsWallPreset(block: Block, item: Product, size: WallSize, paint: THREE.Material) {
  const looks = looksFor(item.color, paint)

  return drawPreset(item, {
    kidsStickers: (index) => stickers(block, size, index, looks),
    kidsChart: (index) => chart(block, size, index, looks),
    kidsMural: (index) => mural(block, size, index, looks),
  })
}

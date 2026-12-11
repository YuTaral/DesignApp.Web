import * as THREE from "three"

import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { across, atCorners, drawPreset, knob, rod, rounded, trimLooks, type Size, type WallSize } from "./model-parts"

type Product = Pick<PlanItem, "label" | "style" | "color">
type Looks = ReturnType<typeof trimLooks> & { paint: THREE.Material }
type Point = [number, number, number]

/** Open shelving: its shelves on panels, posts or leaning ladder sides. */
function shelves(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const tiers = Math.max(3, Math.round(h / 0.42))
  const side = w / 2 - 0.018
  const post = index === 2 ? looks.black : index === 3 ? looks.metal : looks.paint

  if (index === 0) {
    for (const x of [-side, side]) {
      block(0.022, h, d, x + Math.sign(x) * 0.007, h / 2, 0, looks.paint)
    }
  } else if (index === 4) {
    for (const x of [-side, side]) {
      rod(block, [x, 0, -d / 2 + 0.02], [x, h, -d / 2 + 0.02], 0.018, post)
      rod(block, [x, 0, d / 2 - 0.02], [x, h, -d / 2 + 0.05], 0.018, post)
    }
  } else {
    atCorners((x, z) => {
      rod(block, [x * side, 0, z * (d / 2 - 0.02)], [x * side, h, z * (d / 2 - 0.02)], index === 3 ? 0.012 : 0.017, post)
    })
  }

  for (let n = 0; n < tiers; n++) {
    const y = 0.1 + ((h - 0.12) * n) / (tiers - 1)
    // A ladder's shelves get shallower towards the top.
    const depth = index === 4 ? d - (d - 0.12) * (y / h) : d
    const z = (depth - d) / 2

    if (index === 1) {
      across(depth, 4, (at) => block(w - 0.03, 0.022, depth / 4 - 0.014, 0, y, z + at, looks.paint))
    } else if (index === 3) {
      for (const edge of [-1, 1]) {
        rod(block, [-side, y, edge * (d / 2 - 0.02)], [side, y, edge * (d / 2 - 0.02)], 0.009, post)
      }

      across(w - 0.06, Math.round(w / 0.055), (x) => rod(block, [x, y, -d / 2 + 0.02], [x, y, d / 2 - 0.02], 0.004, post))
    } else {
      block(w - 0.03, 0.024, depth, 0, y, z, looks.paint)
    }
  }

  if (index === 2) {
    for (const x of [-side, side]) {
      rod(block, [x, 0.12, -d / 2 + 0.02], [x, h - 0.04, d / 2 - 0.02], 0.007, post)
    }
  }
}

/** A drying rack fixed to the wall. */
function wallAirer(block: Block, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const side = w / 2 - 0.02
  const top = bottom + h
  /** A bar across the whole rack. */
  const bar = (y: number, z: number, radius = 0.008, look: THREE.Material = looks.paint) => rod(block, [-side, y, z], [side, y, z], radius, look)

  if (index === 0) {
    const step = (h * 0.8) / 3

    for (let n = 0; n < 3; n++) {
      const y = bottom + h * 0.1 + step * n

      for (const x of [-side, side]) {
        rod(block, [x, y, 0.015], [x, y + step, d - 0.012], 0.007, looks.metal)
        rod(block, [x, y + step, 0.015], [x, y, d - 0.012], 0.007, looks.metal)
      }

      bar(y, d - 0.012)
      bar(y + step / 2, d / 2)
    }

    bar(bottom + h * 0.9, d - 0.012)
    bar(bottom + h * 0.1, 0.015, 0.014)
    bar(bottom + h * 0.9, 0.015, 0.014)
  } else if (index === 1) {
    const foot: [number, number] = [bottom + 0.03, 0.02]
    const head: [number, number] = [top - 0.03, d - 0.012]

    for (const x of [-side, side]) {
      rod(block, [x, foot[0], foot[1]], [x, head[0], head[1]], 0.014, looks.paint)
      rod(block, [x, head[0] - h * 0.18, 0.012], [x, head[0], head[1]], 0.006, looks.metal)
    }

    for (let n = 0; n < 7; n++) {
      const share = n / 6

      bar(foot[0] + (head[0] - foot[0]) * share, foot[1] + (head[1] - foot[1]) * share, 0.007)
    }
  } else if (index === 2) {
    for (const x of [-side, side]) {
      rod(block, [x, bottom, 0.06], [x, top, 0.06], 0.02, looks.wood)

      for (const y of [bottom + 0.08, top - 0.08]) {
        rod(block, [x, y, 0], [x, y, 0.06], 0.012, looks.wood)
      }
    }

    for (let n = 0; n < 6; n++) {
      bar(bottom + 0.06 + ((h - 0.12) * n) / 5, 0.06, 0.013, looks.wood)
    }
  } else if (index === 3) {
    rounded(block, 0.09, h * 0.8, 0.07, -w / 2 + 0.045, bottom + h / 2, 0.035, 0.025, looks.white)
    rounded(block, 0.035, h * 0.8, 0.05, w / 2 - 0.018, bottom + h / 2, 0.025, 0.012, looks.metal)

    for (let n = 0; n < 6; n++) {
      const y = bottom + h * 0.17 + ((h * 0.66) * n) / 5

      rod(block, [-w / 2 + 0.09, y, 0.045], [w / 2 - 0.035, y, 0.045], 0.004, looks.black)
    }
  } else {
    const hub: Point = [0, bottom + 0.06, 0.03]

    rounded(block, 0.12, 0.09, 0.05, 0, bottom + 0.045, 0.025, 0.02, looks.paint)

    for (let n = 0; n < 7; n++) {
      const turn = ((n - 3) * Math.PI) / 7.4

      rod(block, hub, [Math.sin(turn) * (w / 2), hub[1] + Math.cos(turn) * (h - 0.08), d - 0.012], 0.009, looks.paint)
    }
  }
}

/** A clothes airer standing on the floor, its bars running along its length. */
function floorAirer(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const end = d / 2 - 0.02
  const half = w / 2 - 0.012
  /** A bar along the whole airer, at a place across and above the floor. */
  const bar = (x: number, y: number, radius = 0.007) => rod(block, [x, y, -end], [x, y, end], radius * 1.4, looks.paint)
  /** A strut in the plane of both ends. */
  const ends = (from: [number, number], to: [number, number], radius = 0.012) => {
    for (const z of [-end, end]) {
      rod(block, [from[0], from[1], z], [to[0], to[1], z], radius * 1.35, looks.paint)
    }
  }

  if (index === 0) {
    const deck = h * 0.8

    ends([-half * 0.65, 0], [half * 0.45, deck])
    ends([half * 0.65, 0], [-half * 0.45, deck])
    across(half, 5, (x) => bar(x, deck))

    for (const side of [-1, 1]) {
      ends([side * half * 0.5, deck], [side * half, h], 0.008)

      for (const share of [0.45, 0.72, 1]) {
        bar(side * half * (0.5 + 0.5 * share), deck + (h - deck) * share)
      }
    }
  } else if (index === 1) {
    for (const x of [-half, half]) {
      ends([x, 0], [x, h], 0.014)
    }

    for (const y of [h * 0.3, h * 0.63, h * 0.97]) {
      ends([-half, y], [half, y], 0.008)
      across(half * 2, 7, (x) => bar(x, y))
    }
  } else if (index === 2) {
    for (const side of [-1, 1]) {
      ends([side * half, 0], [0, h])

      for (const share of [0.3, 0.5, 0.7, 0.88]) {
        bar(side * half * (1 - share), h * share)
      }
    }

    ends([-half * 0.7, h * 0.3], [half * 0.7, h * 0.3], 0.007)
    bar(0, h, 0.012)
  } else if (index === 3) {
    ends([-half, 0], [half * 0.85, h - 0.02])
    ends([half, 0], [-half * 0.85, h - 0.02])
    ends([-half, h - 0.01], [half, h - 0.01])

    for (let n = 0; n < 9; n++) {
      bar(-half + (half * 2 * n) / 8, h - 0.01, n % 8 ? 0.006 : 0.012)
    }
  } else {
    const step = h / 3

    for (let n = 0; n < 3; n++) {
      ends([-half, step * n], [half, step * (n + 1)], 0.01)
      ends([half, step * n], [-half, step * (n + 1)], 0.01)
      bar(0, step * (n + 0.5))

      for (const side of [-1, 1]) {
        bar(side * half, step * (n + 1), 0.009)
      }
    }
  }
}

/** A pulley airer hung under the ceiling on cords, its bars running along its length. */
function pulley(block: Block, { w, d, h, bottom, ceiling }: WallSize & { ceiling: number }, index: number, looks: Looks) {
  const side = w / 2 - 0.07
  const half = d / 2 - 0.02
  const middle = d / 2
  const low = bottom + h * 0.2
  /** A bar along the airer, at a place out from the wall and above the floor. */
  const bar = (z: number, y: number, look: THREE.Material, radius = 0.012) => rod(block, [-w / 2, y, z], [w / 2, y, z], radius, look)

  for (const x of [-side, side]) {
    rod(block, [x, low + h * 0.3, middle], [x, Math.max(bottom + h, ceiling), middle], 0.004, looks.black)

    if (index === 0) {
      const arch = block(1, 1, 1, x, low, middle, looks.black, new THREE.TorusGeometry(half, 0.012, 8, 28, Math.PI))

      arch.rotation.y = Math.PI / 2
      arch.scale.set(1, (h * 0.55) / half, 1)
      rod(block, [x, low, middle - half], [x, low, middle + half], 0.009, looks.black)
    } else if (index === 1) {
      rounded(block, 0.03, h * 0.35, d, x, low + h * 0.08, middle, 0.012, looks.wood)
    } else if (index === 3) {
      rod(block, [x, low, middle], [x, low + h * 0.7, middle], 0.012, looks.black)
      rod(block, [x, low, middle - half], [x, low, middle + half], 0.012, looks.black)
      rod(block, [x, low + h * 0.7, middle - half * 0.55], [x, low + h * 0.7, middle + half * 0.55], 0.012, looks.black)
    }
  }

  if (index === 0) {
    for (const [share, rise] of [[-0.95, 0.04], [-0.35, 0.5], [0.35, 0.5], [0.95, 0.04]]) {
      block(w, 0.016, 0.04, 0, low + h * rise, middle + half * share, looks.wood)
    }
  } else if (index === 1) {
    across(d, 5, (z) => bar(middle + z, low + h * 0.08, looks.wood))
  } else if (index === 2) {
    for (const x of [-side, side]) {
      rod(block, [x, low, middle - half], [x, low, middle + half], 0.014, looks.paint)
    }

    for (const share of [-1, -0.33, 0.33, 1]) {
      bar(middle + half * share, low, looks.paint, 0.014)
    }
  } else if (index === 3) {
    for (const share of [-0.9, 0, 0.9]) {
      bar(middle + half * share, low, looks.wood)
    }

    for (const share of [-0.5, 0.5]) {
      bar(middle + half * share, low + h * 0.7, looks.wood)
    }
  } else {
    const hoop = block(1, 1, 1, 0, low, middle, looks.paint, new THREE.TorusGeometry(w / 2 - 0.02, 0.014, 8, 56))

    hoop.rotation.x = Math.PI / 2
    hoop.scale.set(1, half / (w / 2 - 0.02), 1)

    for (const share of [-0.55, 0, 0.55]) {
      const reach = (w / 2 - 0.02) * Math.sqrt(1 - share * share)

      rod(block, [-reach, low, middle + half * share], [reach, low, middle + half * share], 0.009, looks.paint)
    }
  }
}

/** An ironing board's top: square at the left end, narrowing to a rounded nose at the right. */
function boardTop(block: Block, w: number, d: number, y: number, look: THREE.Material) {
  const outline = new THREE.Shape()

  outline.moveTo(-w / 2, -d / 2)
  outline.lineTo(w * 0.15, -d / 2)
  outline.quadraticCurveTo(w * 0.42, -d * 0.2, w / 2, 0)
  outline.quadraticCurveTo(w * 0.42, d * 0.2, w * 0.15, d / 2)
  outline.lineTo(-w / 2, d / 2)

  const slab = new THREE.ExtrudeGeometry(outline, { depth: 0.035, bevelEnabled: false })

  slab.rotateX(-Math.PI / 2)

  return block(1, 1, 1, 0, y - 0.035, 0, look, slab)
}

/** A free-standing ironing board. */
function ironingBoard(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const top = index === 4 ? h - 0.01 : h
  // An iron rest takes the left end of the length.
  const length = index === 4 ? w * 0.82 : w
  const under = top - 0.035
  const leg = index === 2 ? looks.wood : looks.metal
  const reach = length * 0.3

  boardTop(block, length, d, top, looks.paint).position.x = (w - length) / 2

  if (index === 1) {
    rod(block, [0, 0.03, 0], [0, under, 0], 0.035, looks.metal)
    rod(block, [-w * 0.32, 0.02, 0], [w * 0.32, 0.02, 0], 0.02, looks.metal)

    for (const x of [-w * 0.32, w * 0.32]) {
      rod(block, [x, 0.02, -d / 2], [x, 0.02, d / 2], 0.02, looks.metal)
    }

    return
  }

  for (const z of [-d * 0.3, d * 0.3]) {
    for (const lean of [-1, 1]) {
      rod(block, [lean * reach, 0, z], [-lean * reach * 0.8, under, z], index === 2 ? 0.022 : 0.012, leg)
    }
  }

  for (const lean of [-1, 1]) {
    rod(block, [lean * reach, 0.015, -d * 0.4], [lean * reach, 0.015, d * 0.4], 0.014, leg)
  }

  if (index === 3) {
    for (const z of [-d * 0.28, -d * 0.1, d * 0.08, d * 0.26]) {
      rod(block, [-length * 0.24, h * 0.34, z], [length * 0.24, h * 0.34, z], 0.006, looks.metal)
    }

    for (const x of [-length * 0.24, length * 0.24]) {
      rod(block, [x, h * 0.34, -d * 0.3], [x, h * 0.34, d * 0.3], 0.007, looks.metal)
    }
  } else if (index === 4) {
    const edge = -w / 2 + 0.01
    const joint = -w / 2 + w * 0.18

    for (const z of [-d * 0.38, -d * 0.13, d * 0.13, d * 0.38]) {
      rod(block, [joint, under, z], [edge, under, z], 0.007, looks.metal)
    }

    rod(block, [edge, under, -d * 0.38], [edge, under, d * 0.38], 0.01, looks.metal)
  }
}

/** A wall cabinet that holds a fold-down ironing board. */
function boardCabinet(block: Block, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const middle = bottom + h / 2
  const board = 0.022
  const front = d - 0.02

  for (const side of [-1, 1]) {
    block(board, h, front, side * (w - board) / 2, middle, front / 2, looks.paint)
    block(w, board, front, 0, middle + side * (h - board) / 2, front / 2, looks.paint)
  }

  block(w, h, 0.012, 0, middle, 0.006, looks.paint)

  if (index === 4) {
    // The board stands folded up in the open niche, nose uppermost.
    const folded = boardTop(block, h * 0.76, w * 0.7, 0, looks.white)

    folded.position.set(0, bottom + h * 0.55, front * 0.4)
    folded.rotation.set(Math.PI / 2, 0, Math.PI / 2, "ZXY")
    block(w - board * 2, board, front, 0, bottom + h * 0.14, front / 2, looks.paint)

    return
  }

  block(w, h, 0.018, 0, middle, d - 0.011, looks.paint)

  if (index === 1) {
    block(w - 0.09, h - 0.12, 0.006, 0, middle, d - 0.001, looks.dark)
    block(w - 0.12, h - 0.15, 0.008, 0, middle, d + 0.001, looks.paint)
  } else if (index === 2) {
    block(w - 0.07, h - 0.1, 0.006, 0, middle, d - 0.001, looks.mirror)
  } else if (index === 3) {
    across(w - 0.04, 7, (x) => block((w - 0.04) / 12, h - 0.06, 0.012, x, middle, d, looks.wood))
  }

  knob(block, 0.03, w / 2 - 0.045, middle, d + 0.004, looks.black)
}

/** Models the laundry's shelving, floor airers and ironing boards in their chosen construction. */
export function laundryFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const looks = { paint, ...trimLooks(item.color) }

  return drawPreset(item, {
    laundryShelves: (index) => shelves(block, size, index, looks),
    laundryFloorAirer: (index) => floorAirer(block, size, index, looks),
    laundryBoard: (index) => ironingBoard(block, size, index, looks),
  })
}

/** Models the laundry's wall and ceiling airers and ironing board cabinet in their chosen construction. */
export function laundryWallPreset(block: Block, item: Product, size: WallSize & { ceiling: number }, paint: THREE.Material) {
  const looks = { paint, ...trimLooks(item.color) }

  return drawPreset(item, {
    laundryWallAirer: (index) => wallAirer(block, size, index, looks),
    laundryPulley: (index) => pulley(block, size, index, looks),
    laundryBoardCabinet: (index) => boardCabinet(block, size, index, looks),
  })
}

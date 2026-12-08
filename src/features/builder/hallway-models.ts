import * as THREE from "three"

import { BUILDER } from "@/lib/constants"
import type { PlanItem } from "./api"
import type { Block } from "./cabinet-3d"
import { atCorners, disk, drawPreset, rod, rounded, trimLooks, type Size, type WallSize } from "./model-parts"

type Product = Pick<PlanItem, "label" | "style" | "color">
type Looks = ReturnType<typeof trimLooks> & { paint: THREE.Material; mirror: THREE.Material; cane: THREE.Material }

/** The materials the hallway's constructions share, for a product of a color. */
function looksFor(color: string, paint: THREE.Material): Looks {
  return {
    paint,
    ...trimLooks(color),
    mirror: new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, emissive: BUILDER.scene.glass, emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.6 }),
    cane: new THREE.MeshStandardMaterial({ color: "#D3B483", roughness: 0.85 }),
  }
}

/** A round knob or disc standing out from a front face. */
function knob(block: Block, size: number, x: number, y: number, z: number, look: THREE.Material) {
  disk(block, size, size * 0.7, size, x, y, z + size * 0.35, look).rotation.x = Math.PI / 2
}

/** A cabinet's carcass: its sides, top, bottom and back, with the front left open. */
function carcass(block: Block, w: number, d: number, floor: number, h: number, look: THREE.Material) {
  const board = 0.022

  for (const side of [-1, 1]) {
    block(board, h - floor, d, side * (w - board) / 2, (h + floor) / 2, 0, look)
  }

  block(w, board, d, 0, h - board / 2, 0, look)
  block(w, board, d, 0, floor + board / 2, 0, look)
  block(w - board * 2, h - floor - board * 2, 0.012, 0, (h + floor) / 2, -d / 2 + 0.006, look)
}

/** A shoe cabinet with a pair of doors, or open slanted shelves. */
function shoeCabinet(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const floor = index === 2 ? h * 0.18 : 0.04
  const door = (w - 0.05) / 2
  const tall = h - floor - 0.05
  const middle = floor + tall / 2 + 0.025
  const front = d / 2

  carcass(block, w, d, floor, h, looks.paint)

  if (index === 2) {
    atCorners((side, end) => {
      rod(block, [side * (w / 2 - 0.08), floor, end * (d / 2 - 0.06)], [side * (w / 2 - 0.035), 0, end * (d / 2 - 0.03)], 0.022, looks.wood)
    })
  } else {
    block(w - 0.06, floor, d - 0.05, 0, floor / 2, -0.01, looks.dark)
  }

  if (index === 4) {
    const shelves = Math.max(3, Math.round(h / 0.28))

    for (let n = 0; n < shelves; n++) {
      const y = floor + ((h - floor) * (n + 0.45)) / shelves

      block(w - 0.05, 0.018, d * 0.82, 0, y, 0, looks.paint).rotation.x = 0.3
      rod(block, [-w / 2 + 0.03, y - d * 0.1, front - 0.02], [w / 2 - 0.03, y - d * 0.1, front - 0.02], 0.009, looks.metal)
    }

    return
  }

  for (const side of [-1, 1]) {
    const x = side * (door / 2 + 0.003)

    block(door, tall, 0.018, x, middle, front - 0.006, looks.paint)

    if (index === 0) {
      for (let y = middle - tall / 2 + 0.07; y < middle + tall / 2 - 0.05; y += 0.045) {
        block(door - 0.08, 0.016, 0.012, x, y, front + 0.006, looks.dark).rotation.x = 0.5
      }
    } else if (index === 1) {
      block(door - 0.09, tall - 0.1, 0.008, x, middle, front + 0.005, looks.dark)
      block(door - 0.12, tall - 0.13, 0.01, x, middle, front + 0.008, looks.paint)
    } else if (index === 3) {
      const ribs = Math.floor(door / 0.035)

      for (let n = 0; n < ribs; n++) {
        const rib = x - door / 2 + (door * (n + 0.5)) / ribs

        rod(block, [rib, middle - tall / 2 + 0.01, front + 0.003], [rib, middle + tall / 2 - 0.01, front + 0.003], 0.012, looks.paint)
      }
    }

    knob(block, 0.03, side * 0.035, middle + tall * 0.1, front + (index === 3 ? 0.014 : 0.004), index === 2 ? looks.wood : looks.metal)
  }
}

/** A slim tilt-out shoe cabinet: stacked flaps that hinge at their foot. */
function tiltCabinet(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const floor = index === 1 ? h * 0.16 : 0.03
  const drawer = index === 2 ? h * 0.15 : 0
  const flaps = 2
  const each = (h - floor - drawer - 0.04) / flaps
  const front = d / 2

  carcass(block, w, d, floor, h, looks.paint)

  if (index === 1) {
    atCorners((side, end) => {
      rod(block, [side * (w / 2 - 0.04), floor, end * (d / 2 - 0.04)], [side * (w / 2 - 0.04), 0, end * (d / 2 - 0.04)], 0.018, looks.wood)
    })
  } else {
    block(w - 0.05, floor, d - 0.04, 0, floor / 2, -0.01, looks.dark)
  }

  for (let n = 0; n < flaps; n++) {
    const y = floor + 0.02 + each * (n + 0.5)

    block(w - 0.05, each - 0.014, 0.018, 0, y, front - 0.004, looks.paint)

    if (index === 3) {
      for (let slat = 0; slat < Math.floor((w - 0.07) / 0.05); slat++) {
        block(0.028, each - 0.05, 0.012, -w / 2 + 0.06 + slat * 0.05, y, front + 0.009, looks.wood)
      }
    } else if (index === 4) {
      block(w - 0.14, each - 0.1, 0.006, 0, y, front + 0.007, looks.cane)

      for (let line = 1; line < 6; line++) {
        block(w - 0.14, 0.004, 0.004, 0, y - (each - 0.1) / 2 + ((each - 0.1) * line) / 6, front + 0.012, looks.dark)
      }
    }

    block(w * (index === 0 ? 0.5 : 0.18), 0.016, 0.022, 0, y + each / 2 - 0.035, front + 0.02, looks.metal)
  }

  if (drawer > 0) {
    const y = h - 0.025 - drawer / 2

    block(w - 0.05, drawer - 0.012, 0.018, 0, y, front - 0.004, looks.paint)
    knob(block, 0.03, 0, y, front + 0.004, looks.metal)
  }
}

/** An entryway bench, with its cushion or shoe shelf by name. */
function bench(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const cushion = /cushioned/i.test(item.label) ? 0.07 : 0
  const shelf = /shoe shelf/i.test(item.label)
  const seat = h - cushion
  const top = 0.04
  const legs = index === 3 ? looks.black : looks.wood

  if (index === 2) {
    for (let n = 0; n < 5; n++) {
      rounded(block, w, top, d / 5 - 0.012, 0, seat - top / 2, -d / 2 + (d * (n + 0.5)) / 5, 0.01, looks.paint)
    }
  } else {
    rounded(block, w, top, d, 0, seat - top / 2, 0, 0.012, looks.paint)
  }

  if (cushion > 0) {
    rounded(block, index === 2 ? w * 0.66 : w - 0.02, cushion, d - 0.02, 0, seat + cushion / 2, 0, 0.03, looks.white)
  }

  if (index === 1) {
    for (const side of [-1, 1]) {
      rounded(block, 0.04, seat - top, d - 0.02, side * (w / 2 - 0.05), (seat - top) / 2, 0, 0.012, looks.paint)
    }
  } else {
    atCorners((side, end) => {
      const [x, z] = [side * (w / 2 - (index === 0 ? 0.15 : 0.06)), end * (d / 2 - (index === 0 ? 0.08 : 0.05))]
      const spread = index === 0 ? 0.11 : 0

      rod(block, [x, seat - top, z], [x + side * spread, 0, z + end * spread * 0.5], index === 3 ? 0.014 : 0.024, legs)
    })

    if (index === 3) {
      atCorners((side, end) => {
        rod(block, [side * (w / 2 - 0.06), 0.04, end * (d / 2 - 0.05)], [0, 0.04, end * (d / 2 - 0.05)], 0.01, legs)
      })
    }
  }

  if (index === 4) {
    const box = seat * 0.28

    block(w - 0.12, box, d - 0.06, 0, seat - top - box / 2, -0.01, looks.paint)

    for (const side of [-1, 1]) {
      block(w * 0.4, box - 0.025, 0.016, side * w * 0.215, seat - top - box / 2, d / 2 - 0.03, looks.dark)
      knob(block, 0.028, side * w * 0.215, seat - top - box / 2, d / 2 - 0.022, looks.metal)
    }
  }

  if (shelf) {
    for (let n = 0; n < 3; n++) {
      block(w - 0.1, 0.018, d / 4, 0, seat * 0.24, -d / 3 + (d / 3) * n, index === 3 ? looks.black : looks.paint)
    }
  }
}

/** A J-shaped metal coat hook below a point on its backing. */
function hook(block: Block, x: number, y: number, z: number, look: THREE.Material) {
  rod(block, [x, y, z], [x, y - 0.05, z + 0.025], 0.007, look)
  rod(block, [x, y - 0.05, z + 0.025], [x, y - 0.035, z + 0.055], 0.007, look)
  block(1, 1, 1, x, y - 0.033, z + 0.058, look, new THREE.SphereGeometry(0.01, 10, 8))
}

/** Runs a drawing at evenly spaced places across a width. */
function across(w: number, count: number, draw: (x: number, n: number) => void) {
  for (let n = 0; n < count; n++) {
    draw(-w / 2 + (w * (n + 0.5)) / count, n)
  }
}

/** A coat hook rail without a shelf. */
function hooks(block: Block, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const middle = bottom + h / 2

  if (index === 3) {
    rod(block, [-w / 2, bottom + h * 0.8, 0.03], [w / 2, bottom + h * 0.8, 0.03], 0.012, looks.metal)

    for (const side of [-1, 1]) {
      knob(block, 0.05, side * (w / 2 - 0.03), bottom + h * 0.8, 0, looks.metal)
    }
  } else if (index !== 4) {
    rounded(block, w, index === 0 ? h : h * 0.5, 0.022, 0, middle, 0.011, 0.008, index === 0 ? looks.wood : looks.paint)
  } else {
    rounded(block, w, h, 0.016, 0, middle, 0.008, 0.006, looks.paint)
  }

  across(w, 5, (x) => {
    if (index === 1) {
      rod(block, [x, middle, 0.02], [x, middle + 0.015, d - 0.01], 0.012, looks.wood)
      block(1, 1, 1, x, middle + 0.016, d - 0.008, looks.wood, new THREE.SphereGeometry(0.02, 14, 10))
    } else if (index === 4) {
      block(w * 0.09, h * 0.75, 0.025, x, middle, 0.032, looks.wood).rotation.x = x < 0 ? 0 : 0.45
    } else {
      hook(block, x, index === 3 ? bottom + h * 0.8 : middle + h * 0.2, index === 3 ? 0.03 : 0.022, index === 0 ? looks.black : looks.metal)

      if (index === 2) {
        rod(block, [x, middle + h * 0.2, 0.022], [x, middle + h * 0.45, d - 0.01], 0.007, looks.metal)
      }
    }
  })
}

/** Coat hooks under a shelf. */
function hookShelf(block: Block, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const top = bottom + h
  const board = 0.022
  const rail = h * 0.4

  if (index === 1) {
    for (let n = 0; n < 4; n++) {
      block(w, board, d / 4 - 0.012, 0, top - board / 2, (d * (n + 0.5)) / 4, looks.paint)
    }
    rod(block, [-w / 2, top + 0.035, d - 0.012], [w / 2, top + 0.035, d - 0.012], 0.008, looks.metal)
  } else {
    block(w, board, d, 0, top - board / 2, d / 2, looks.paint)
  }

  if (index === 4) {
    block(w, h - board, 0.018, 0, bottom + (h - board) / 2, 0.009, looks.paint)
    block(w * 0.5, h - board - 0.05, 0.006, 0, bottom + (h - board) / 2, 0.021, looks.mirror)
  } else {
    block(w, rail, 0.018, 0, bottom + rail / 2, 0.009, looks.paint)
  }

  if (index === 2) {
    across(w + board, 4, (x) => block(board, h * 0.45, d * 0.9, Math.max(-(w - board) / 2, Math.min((w - board) / 2, x)), top - board - h * 0.22, d * 0.45, looks.paint))
    block(w, board, d * 0.9, 0, top - board - h * 0.45, d * 0.45, looks.paint)

    for (const side of [-1, 1]) {
      block(board, h * 0.45, d * 0.9, side * (w - board) / 2, top - board - h * 0.22, d * 0.45, looks.paint)
    }
  } else {
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.05)

      if (index === 3) {
        rod(block, [x, bottom + 0.02, 0.02], [x, top - board, d - 0.03], 0.009, looks.black)
        rod(block, [x, bottom, 0.012], [x, top - board, 0.012], 0.009, looks.black)
      } else if (index === 0) {
        block(board, h - board, d * 0.4, x, bottom + (h - board) / 2, d * 0.2, looks.paint)
      }
    }
  }

  across(index === 4 ? w : w * 0.86, 4, (x) => {
    if (index !== 4 || Math.abs(x) > w * 0.28) {
      hook(block, x, bottom + rail * 0.8, 0.02, looks.metal)
    }
  })
}

/** A wooden peg rail. */
function pegRail(block: Block, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const middle = bottom + h / 2

  if (index === 3) {
    rounded(block, w, h * 0.65, 0.022, 0, bottom + h * 0.65, 0.011, 0.006, looks.paint)
    across(w, 10, (x) => {
      disk(block, w / 10, 0.02, w / 10 * 0.8, x, bottom + h * 0.34, 0.01, looks.paint).rotation.x = Math.PI / 2
    })
  } else {
    rounded(block, w, h * 0.7, 0.022, 0, middle, 0.011, 0.008, looks.paint)
  }

  across(w, 6, (x) => {
    if (index === 2) {
      block(0.025, 0.025, d - 0.022, x, middle, 0.022 + (d - 0.022) / 2, looks.wood)
    } else if (index === 4) {
      rod(block, [x, middle, 0.02], [x, middle, d - 0.02], 0.009, looks.wood)
      disk(block, 0.055, 0.016, 0.055, x, middle, d - 0.012, looks.wood).rotation.x = Math.PI / 2
    } else {
      rod(block, [x, middle - 0.005, 0.02], [x, middle + 0.02, d - 0.008], index === 1 ? 0.009 : 0.014, looks.wood)

      if (index === 1) {
        block(1, 1, 1, x, middle + 0.021, d - 0.006, looks.wood, new THREE.SphereGeometry(0.021, 14, 10))
      }
    }
  })
}

/** A hall tree: a seat with a back that carries coat hooks. */
function hallTree(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const seat = h * 0.25
  const back = -d / 2 + 0.015
  const frame = index === 2 ? looks.black : looks.paint

  if (index === 2) {
    for (const side of [-1, 1]) {
      rod(block, [side * (w / 2 - 0.02), 0, back], [side * (w / 2 - 0.02), h, back], 0.018, frame)
      rod(block, [side * (w / 2 - 0.02), 0, d / 2 - 0.02], [side * (w / 2 - 0.02), seat, d / 2 - 0.02], 0.018, frame)
    }
    for (const y of [h * 0.74, h - 0.02]) {
      rod(block, [-w / 2 + 0.02, y, back], [w / 2 - 0.02, y, back], 0.014, frame)
    }
    block(w, 0.035, d, 0, seat, 0, looks.wood)
    block(w - 0.06, 0.018, d - 0.06, 0, seat * 0.25, 0, looks.wood)
  } else {
    for (const side of [-1, 1]) {
      block(0.035, seat, d, side * (w - 0.035) / 2, seat / 2, 0, frame)
      block(0.05, h - seat, 0.035, side * (w - 0.05) / 2, (h + seat) / 2, back + 0.003, frame)
    }
    block(w, 0.04, d, 0, seat, 0, frame)
    block(w, 0.05, 0.1, 0, h - 0.025, -d / 2 + 0.05, frame)
    block(w - 0.07, 0.025, d - 0.04, 0, 0.05, 0, frame)
  }

  if (index === 0) {
    block(w - 0.1, h - seat - 0.06, 0.018, 0, (h + seat) / 2 - 0.02, back, frame)
    for (const side of [-1, 1]) {
      block(w * 0.34, (h - seat) * 0.45, 0.008, side * w * 0.2, seat + (h - seat) * 0.32, back + 0.012, looks.dark)
    }
  } else if (index === 1) {
    across(w - 0.1, 7, (x) => block((w - 0.1) / 11, h - seat - 0.06, 0.018, x, (h + seat) / 2 - 0.02, back, frame))
  } else if (index === 3) {
    block(w - 0.1, h - seat - 0.06, 0.018, 0, (h + seat) / 2 - 0.02, back, frame)
    block(w * 0.5, (h - seat) * 0.62, 0.008, 0, seat + (h - seat) * 0.4, back + 0.013, looks.mirror)
  } else if (index === 4) {
    block(w - 0.1, h * 0.12, 0.018, 0, h * 0.77, back, frame)
    for (const x of [-w / 6, w / 6]) {
      block(0.025, seat - 0.06, d - 0.04, x, seat / 2, 0, frame)
    }
  }

  across(index === 3 ? w * 0.98 : w * 0.86, 4, (x) => {
    hook(block, x, h * 0.78, back + 0.014, index === 2 ? looks.black : looks.metal)
  })
}

/** A free-standing clothes rail. */
function clothesRail(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const frame = index === 1 ? looks.wood : looks.paint
  const side = w / 2 - 0.02

  for (const x of [-side, side]) {
    if (index === 1) {
      for (const end of [-1, 1]) {
        rod(block, [x, 0, end * (d / 2 - 0.02)], [x, h, 0], 0.022, frame)
      }
    } else if (index === 3) {
      rod(block, [x, 0, 0], [x, h - w * 0.18, 0], 0.018, frame)
      rod(block, [x, 0.02, -d / 2], [x, 0.02, d / 2], 0.018, frame)
    } else {
      rod(block, [x, 0, 0], [x, h, 0], 0.018, frame)
      rod(block, [x, 0.02, -d / 2], [x, 0.02, d / 2], 0.018, frame)
    }
  }

  if (index === 3) {
    const arch = block(1, 1, 1, 0, h - w * 0.18, 0, frame, new THREE.TorusGeometry(side, 0.018, 10, 40, Math.PI))

    arch.scale.set(1, (w * 0.18) / side, 1)
    rod(block, [-side, h - w * 0.18, 0], [side, h - w * 0.18, 0], 0.014, frame)
  } else {
    rod(block, [-side, h - 0.02, 0], [side, h - 0.02, 0], 0.016, frame)
  }

  rod(block, [-side, 0.08, 0], [side, 0.08, 0], 0.014, frame)

  if (index === 2) {
    for (const z of [-d * 0.3, 0, d * 0.3]) {
      block(w - 0.04, 0.02, d * 0.22, 0, 0.16, z, looks.wood)
    }
  } else if (index === 4) {
    rod(block, [-side, h * 0.55, 0], [side, h * 0.55, 0], 0.016, frame)
  }
}

/** A free-standing coat stand. */
function coatStand(block: Block, { w, h }: Size, index: number, looks: Looks) {
  const reach = w / 2
  const pole = index === 4 ? looks.paint : looks.wood

  if (index === 4) {
    block(0.05, h - 0.03, 0.05, 0, h / 2, 0, pole)
    block(w * 0.9, 0.035, 0.05, 0, 0.018, 0, pole)
    block(0.05, 0.035, w * 0.9, 0, 0.018, 0, pole)
  } else {
    rod(block, [0, index === 0 ? h * 0.12 : 0.02, 0], [0, h, 0], 0.025, index === 1 ? looks.paint : pole)
  }

  if (index === 1) {
    disk(block, w * 0.9, 0.04, w * 0.9, 0, 0.02, 0, looks.black)
  } else if (index !== 4) {
    for (let n = 0; n < 3; n++) {
      const turn = (n * Math.PI * 2) / 3
      const [x, z] = [Math.cos(turn), Math.sin(turn)]

      rod(block, [0, h * (index === 3 ? 0.3 : 0.2), 0], [x * reach * 0.9, 0, z * reach * 0.9], 0.018, looks.wood)
    }
  }

  for (let n = 0; n < 6; n++) {
    const turn = (n * Math.PI) / 3 + 0.4
    const [x, z] = [Math.cos(turn), Math.sin(turn)]
    const y = h * (index === 2 ? 0.58 + n * 0.07 : n % 2 ? 0.82 : 0.92)
    const metal = index === 1 ? looks.metal : pole

    if (index === 3) {
      rod(block, [0, y - 0.06, 0], [x * reach * 0.55, y - 0.04, z * reach * 0.55], 0.014, pole)
      rod(block, [x * reach * 0.55, y - 0.04, z * reach * 0.55], [x * reach * 0.62, y + 0.07, z * reach * 0.62], 0.014, pole)
    } else if (index === 4) {
      rod(block, [0, y - 0.03, 0], [x * reach * 0.5, y, z * reach * 0.5], 0.012, looks.metal)
    } else {
      rod(block, [0, y - 0.05, 0], [x * reach * 0.65, y + 0.03, z * reach * 0.65], 0.013, metal)
      block(1, 1, 1, x * reach * 0.65, y + 0.03, z * reach * 0.65, metal, new THREE.SphereGeometry(0.02, 12, 8))
    }
  }
}

/** A ring lying flat, such as a stand's rim. */
function ring(block: Block, radius: number, thickness: number, y: number, look: THREE.Material) {
  block(1, 1, 1, 0, y, 0, look, new THREE.TorusGeometry(radius, thickness, 8, 40)).rotation.x = Math.PI / 2
}

/** A metal umbrella stand. */
function umbrellaStand(block: Block, { w, h }: Size, index: number, looks: Looks) {
  const radius = w / 2 - 0.008

  if (index === 0 || index === 4) {
    disk(block, w, h, w, 0, h / 2, 0, looks.paint)
    disk(block, w * 0.86, 0.01, w * 0.86, 0, h, 0, looks.black)
    ring(block, radius, 0.009, h, looks.metal)

    if (index === 0) {
      disk(block, w * 1.02, h * 0.07, w * 1.02, 0, h * 0.78, 0, looks.metal)
    } else {
      for (let n = 0; n < 18; n++) {
        const turn = (n * Math.PI) / 9

        rod(block, [Math.cos(turn) * w / 2, 0.01, Math.sin(turn) * w / 2], [Math.cos(turn) * w / 2, h - 0.02, Math.sin(turn) * w / 2], 0.009, looks.dark)
      }
    }

    return
  }

  if (index === 3) {
    atCorners((side, end) => {
      rod(block, [side * radius, 0, end * radius], [side * radius, h, end * radius], 0.009, looks.paint)
    })
    for (const y of [0.012, h]) {
      for (const side of [-1, 1]) {
        rod(block, [-radius, y, side * radius], [radius, y, side * radius], 0.009, looks.paint)
        rod(block, [side * radius, y, -radius], [side * radius, y, radius], 0.009, looks.paint)
      }
    }
    block(w, 0.012, w, 0, 0.006, 0, looks.dark)

    return
  }

  disk(block, w, 0.03, w, 0, 0.015, 0, looks.paint)

  if (index === 1) {
    for (let n = 0; n < 10; n++) {
      const turn = (n * Math.PI) / 5

      rod(block, [Math.cos(turn) * radius, 0.02, Math.sin(turn) * radius], [Math.cos(turn) * radius, h, Math.sin(turn) * radius], 0.006, looks.paint)
    }
    ring(block, radius, 0.008, h, looks.paint)
    ring(block, radius, 0.006, h * 0.5, looks.paint)
  } else {
    for (let n = 0; n < 10; n++) {
      const turn = (n * Math.PI) / 5
      const slat = block(w * 0.18, h - 0.1, 0.008, Math.cos(turn) * radius, h / 2, Math.sin(turn) * radius, looks.paint)

      slat.rotation.y = Math.PI / 2 - turn
    }
    disk(block, w * 1.01, 0.05, w * 1.01, 0, h - 0.025, 0, looks.paint)
    disk(block, w * 0.86, 0.01, w * 0.86, 0, h, 0, looks.black)
  }
}

/** A ceramic umbrella stand: a glazed vessel in the chosen shape. */
function ceramicStand(block: Block, { w, h }: Size, index: number, looks: Looks) {
  const glaze = new THREE.MeshStandardMaterial({ color: (looks.paint as THREE.MeshStandardMaterial).color, roughness: 0.18, side: THREE.DoubleSide })
  /** The radius at each tenth of the height, as a share of the half width. */
  const profile = [[0.86, 0.86, 0.86], [0.62, 0.74, 1], [0.86, 0.86, 0.86], [0.66, 1, 0.68]][index]

  if (index === 4) {
    rounded(block, w * 0.9, h, w * 0.9, 0, h / 2, 0, 0.025, glaze)
    block(w * 0.72, 0.008, w * 0.72, 0, h, 0, looks.black)

    return
  }

  const [foot, middle, lip] = profile
  const curve = new THREE.SplineCurve([new THREE.Vector2((w / 2) * foot, 0), new THREE.Vector2((w / 2) * middle, h * 0.5), new THREE.Vector2((w / 2) * lip, h)])

  block(1, 1, 1, 0, 0, 0, glaze, new THREE.LatheGeometry([new THREE.Vector2(0, 0), ...curve.getPoints(20)], 40))
  disk(block, w * lip * 0.88, 0.006, w * lip * 0.88, 0, h * 0.97, 0, looks.black)
  ring(block, (w / 2) * lip - 0.004, 0.008, h, glaze)

  if (index === 2) {
    for (const y of [0.22, 0.34, 0.74]) {
      disk(block, w * 0.87, h * 0.05, w * 0.87, 0, h * y, 0, looks.white)
    }
  }
}

/** Models the hallway's cabinets, benches and stands in their chosen construction. */
export function hallwayFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const looks = looksFor(item.color, paint)

  return drawPreset(item, {
    hallShoe: (index) => shoeCabinet(block, size, index, looks),
    hallTilt: (index) => tiltCabinet(block, size, index, looks),
    hallBench: (index) => bench(block, item, size, index, looks),
    hallTree: (index) => hallTree(block, size, index, looks),
    hallRail: (index) => clothesRail(block, size, index, looks),
    hallPole: (index) => coatStand(block, size, index, looks),
    hallUmbrella: (index) => umbrellaStand(block, size, index, looks),
    hallCeramic: (index) => ceramicStand(block, size, index, looks),
  })
}

/** Models the hallway's coat hooks and peg rails in their chosen construction. */
export function hallwayWallPreset(block: Block, item: Product, size: WallSize, paint: THREE.Material) {
  const looks = looksFor(item.color, paint)

  return drawPreset(item, {
    hallHooks: (index) => hooks(block, size, index, looks),
    hallHookShelf: (index) => hookShelf(block, size, index, looks),
    hallPegs: (index) => pegRail(block, size, index, looks),
  })
}

import * as THREE from "three"

import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { bedding, arch, armoireBody, canePanel, canopyFrame, carcass, clothesRail, curve, daybedFrame, extraLooks, flutes, metalBed, murphyFront, roundSkirt, screen, soft, squareSkirt, stadium, strut, styledKit, vanityDesk, type Draw, type Kit } from "./extra-kit"
import { across, atCorners, disk, knob, rod, rounded, type Size } from "./model-parts"
import { roomExtras } from "./room-extra-models"

/*
 * The trending furniture (arched and canopy beds, fluted and cane storage, curved seats...). Each catalog variant has
 * its own construction, found by its label: the bedroom's are here, the other rooms' in room-extra-models.ts.
 */

/** The bedroom constructions that take a style's finish all over: frames, and cabinets built into a wall. */
const finished = new Set([
  "vintage iron bed", "brass bed", "arched iron bed",
  "arched clothes rack", "double clothes rack", "clothes rack with shoe shelf", "arched standing mirror",
  "wavy standing mirror", "oval cheval mirror", "arched folding screen", "slatted room divider", "rattan folding screen",
])

/** The bedroom constructions that take no feet in a style (on legs of their own, or built in); the style's finish goes on their legs and handles. */
const legged = new Set([
  "murphy bed", "murphy bed with shelves", "open murphy bed", "daybed with bolsters", "vanity with round mirror", "hollywood vanity", "vanity with folding mirror", "vanity stool",
  "tufted vanity bench", "scroll-arm bench", "shell accent chair", "scalloped skirted table", "pet sofa bed",
])

const constructions: Record<string, Draw> = {
  "arched upholstered bed": (k) => {
    soft(k, k.w, 0.32, k.d - 0.12, 0, 0.19, 0.06)
    arch(k, k.w, k.h, 0.12, 0, 0, -k.d / 2 + 0.06)
    bedding(k, k.w - 0.14, k.d - 0.24, 0, 0.06, 0.35)
  },
  "channel-tufted arched bed": (k) => {
    soft(k, k.w, 0.32, k.d - 0.14, 0, 0.19, 0.07)
    arch(k, k.w, k.h, 0.08, 0, 0, -k.d / 2 + 0.04)

    across(k.w * 0.94, 9, (x) => {
      const rise = Math.min(k.w / 2, k.h * 0.55)
      const height = k.h - rise + rise * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) + k.w * 0.052) / (k.w / 2)) ** 2)) - 0.03

      soft(k, k.w * 0.1, height, 0.07, x, height / 2, -k.d / 2 + 0.105)
    })

    bedding(k, k.w - 0.14, k.d - 0.28, 0, 0.07, 0.35)
  },
  "curved wraparound bed": (k) => {
    soft(k, k.w - 0.12, 0.32, k.d - 0.15, 0, 0.19, 0.07, k.paint, 0.12)
    curve(k, k.w / 2 - 0.07, k.d * 0.34, Math.PI * 0.52, Math.PI * 1.48, 0, k.h, 0.14, k.paint, -k.d / 2 + k.d * 0.34 + 0.07)

    bedding(k, k.w - 0.38, k.d - 0.3, 0, 0.08, 0.35)
  },
  "four-poster bed": (k) => {
    canopyFrame(k, 0.07)
    k.block(k.w, 0.3, k.d, 0, 0.22, 0)
    k.block(k.w - 0.14, k.h * 0.3, 0.04, 0, 0.37 + k.h * 0.15, -k.d / 2 + 0.05)
    bedding(k, k.w - 0.16, k.d - 0.18, 0, 0.02, 0.37)
  },
  "canopy bed with curtains": (k) => {
    canopyFrame(k, 0.055)
    k.block(k.w, 0.3, k.d, 0, 0.22, 0)
    bedding(k, k.w - 0.14, k.d - 0.16, 0, 0.02, 0.37)

    atCorners((side, end) => {
      for (let fold = 0; fold < 4; fold++) {
        k.block(1, 1, 1, side * (k.w / 2 - 0.01), k.h / 2, end * (k.d / 2 - 0.06 - fold * 0.065), k.looks.sheer, new THREE.CylinderGeometry(0.035, 0.05, k.h - 0.08, 10))
      }
    })

    k.block(k.w - 0.1, 0.01, k.d - 0.1, 0, k.h - 0.02, 0, k.looks.sheer).castShadow = false
  },
  "low canopy bed": (k) => {
    canopyFrame(k, 0.035)
    soft(k, k.w, 0.2, k.d, 0, 0.14, 0)
    bedding(k, k.w - 0.1, k.d - 0.12, 0, 0.02, 0.24, 0.2)
  },
  "low platform bed": (k) => {
    k.block(k.w * 0.82, 0.08, k.d * 0.82, 0, 0.04, 0, k.looks.dark)
    k.block(k.w, 0.16, k.d, 0, 0.16, 0)
    k.block(k.w, k.h - 0.24, 0.06, 0, 0.24 + (k.h - 0.24) / 2, -k.d / 2 + 0.03)
    bedding(k, k.w - 0.24, k.d - 0.22, 0, 0.02, 0.24, 0.2)
  },
  "platform bed with side ledges": (k) => {
    const bed = k.w * 0.64

    k.block(bed, 0.28, k.d - 0.06, 0, 0.14, 0.03)
    k.block(k.w, k.h, 0.06, 0, k.h / 2, -k.d / 2 + 0.03)

    for (const side of [-1, 1]) {
      k.block((k.w - bed) / 2, 0.05, 0.42, side * (k.w + bed) / 4, 0.42, -k.d / 2 + 0.27)
      disk(k.block, 0.12, 0.2, 0.12, side * (k.w / 2 - 0.2), 0.545, -k.d / 2 + 0.25, k.looks.linen, 0.6)
    }

    bedding(k, bed - 0.08, k.d - 0.16, 0, 0.04, 0.28)
  },
  "floating platform bed": (k) => {
    k.block(k.w * 0.6, 0.2, k.d * 0.62, 0, 0.1, 0, k.looks.black)
    k.block(k.w, 0.12, k.d, 0, 0.26, 0)
    k.block(k.w * 0.94, 0.012, k.d * 0.94, 0, 0.194, 0, k.looks.bulb)
    soft(k, k.w, k.h - 0.32, 0.09, 0, 0.32 + (k.h - 0.32) / 2, -k.d / 2 + 0.045)
    bedding(k, k.w - 0.2, k.d - 0.24, 0, 0.04, 0.32)
  },
  "storage bed with drawers": (k) => {
    k.block(k.w, 0.4, k.d - 0.08, 0, 0.2, 0.04)
    soft(k, k.w, k.h, 0.09, 0, k.h / 2, -k.d / 2 + 0.045)

    for (const side of [-1, 1]) {
      across(k.d * 0.86, 2, (z) => {
        k.block(0.018, 0.28, k.d * 0.4, side * (k.w / 2 + 0.006), 0.21, z + 0.04)
        k.block(0.02, 0.018, 0.16, side * (k.w / 2 + 0.022), 0.28, z + 0.04, k.looks.brass)
      })
    }

    bedding(k, k.w - 0.1, k.d - 0.18, 0, 0.05, 0.4)
  },
  "storage bed with shelf headboard": (k) => {
    const head = 0.26

    k.block(k.w, 0.4, k.d - head, 0, 0.2, head / 2)
    k.block(k.w, k.h, 0.025, 0, k.h / 2, -k.d / 2 + 0.012, k.looks.dark)

    for (const y of [0.015, 0.45, 0.78, k.h - 0.015]) {
      k.block(k.w, 0.03, head, 0, y, -k.d / 2 + head / 2)
    }

    for (const x of [-k.w / 2 + 0.015, -k.w / 6, k.w / 6, k.w / 2 - 0.015]) {
      k.block(0.03, k.h, head, x, k.h / 2, -k.d / 2 + head / 2)
    }

    bedding(k, k.w - 0.1, k.d - head - 0.1, 0, head / 2, 0.4)
  },
  "lift-up ottoman bed": (k) => {
    soft(k, k.w, 0.42, k.d - 0.1, 0, 0.21, 0.05)
    soft(k, k.w, k.h, 0.1, 0, k.h / 2, -k.d / 2 + 0.05)

    across(k.w * 0.92, 5, (x) => {
      soft(k, k.w * 0.175, k.h - 0.5, 0.05, x, 0.46 + (k.h - 0.5) / 2, -k.d / 2 + 0.115)
    })

    k.block(0.2, 0.035, 0.03, 0, 0.34, k.d / 2 + 0.012, k.looks.dark)
    bedding(k, k.w - 0.1, k.d - 0.22, 0, 0.06, 0.42)
  },
  "vintage iron bed": (k) => {
    metalBed(k, k.paint, false)
  },
  "brass bed": (k) => {
    metalBed(k, k.looks.brass, false)
  },
  "arched iron bed": (k) => {
    metalBed(k, k.paint, true)
  },
  "daybed": (k) => {
    daybedFrame(k, 0.3)
    soft(k, k.w - 0.2, 0.18, k.d - 0.12, 0, 0.39, 0.04, k.looks.linen, 0.05)

    across(k.w - 0.3, 3, (x) => {
      soft(k, (k.w - 0.4) / 3, 0.34, 0.14, x, 0.65, -k.d / 2 + 0.17, k.looks.throw, 0.065)
    })
  },
  "daybed with trundle": (k) => {
    daybedFrame(k, 0.5)
    k.block(k.w - 0.16, 0.26, 0.02, 0, 0.19, k.d / 2 + 0.008, k.looks.dark)
    k.block(k.w * 0.25, 0.022, 0.03, 0, 0.25, k.d / 2 + 0.03, k.looks.brass)
    soft(k, k.w - 0.2, 0.18, k.d - 0.12, 0, 0.59, 0.04, k.looks.linen, 0.05)

    across(k.w - 0.3, 2, (x) => {
      soft(k, (k.w - 0.5) / 2, 0.3, 0.14, x, 0.82, -k.d / 2 + 0.17, k.looks.throw, 0.065)
    })
  },
  "daybed with bolsters": (k) => {
    atCorners((side, end) => {
      rod(k.block, [side * (k.w / 2 - 0.1), 0, end * (k.d / 2 - 0.1)], [side * (k.w / 2 - 0.1), 0.24, end * (k.d / 2 - 0.1)], 0.025, k.looks.wood)
    })

    k.block(k.w, 0.14, k.d, 0, 0.31, 0, k.looks.wood)
    soft(k, k.w, 0.2, k.d, 0, 0.48, 0)

    for (const side of [-1, 1]) {
      const bolster = k.block(1, 1, 1, side * (k.w / 2 - 0.14), 0.71, 0, k.paint, new THREE.CylinderGeometry(0.13, 0.13, k.d * 0.94, 24))

      bolster.rotation.x = Math.PI / 2
    }
  },
  "murphy bed": (k) => {
    murphyFront(k, k.w, 0)
  },
  "murphy bed with shelves": (k) => {
    const middle = k.w * 0.6
    const side = (k.w - middle) / 2

    murphyFront(k, middle, 0)

    for (const at of [-1, 1]) {
      const x = at * (middle + side) / 2

      k.block(side, k.h, 0.02, x, k.h / 2, -k.d / 2 + 0.01, k.looks.dark)

      for (const edge of [-1, 1]) {
        k.block(0.025, k.h, k.d, x + edge * (side / 2 - 0.0125), k.h / 2, 0)
      }

      k.block(side, 0.75, k.d, x, 0.375, 0)

      for (const level of [0.5, 0.67, 0.835, 0.99]) {
        k.block(side, 0.025, k.d, x, k.h * level, 0)
      }
    }
  },
  "open murphy bed": (k) => {
    const cabinet = 0.3
    const back = -k.d / 2

    k.block(k.w, k.h, 0.03, 0, k.h / 2, back + 0.015, k.looks.dark)
    k.block(k.w, 0.06, cabinet, 0, k.h - 0.03, back + cabinet / 2)

    for (const side of [-1, 1]) {
      k.block(0.06, k.h, cabinet, side * (k.w / 2 - 0.03), k.h / 2, back + cabinet / 2)
    }

    k.block(k.w - 0.14, 0.14, k.d - cabinet + 0.1, 0, 0.3, (cabinet - 0.1) / 2)
    k.block(k.w - 0.3, 0.23, 0.04, 0, 0.115, k.d / 2 - 0.12, k.looks.metal)
    bedding(k, k.w - 0.22, k.d - cabinet, 0, cabinet / 2 - 0.02, 0.37, 0.2)
  },
  "fluted two-drawer nightstand": (k) => {
    const { front, middle, height } = carcass(k, k.h * 0.14)

    for (const half of [-1, 1]) {
      flutes(k, k.w - 0.04, height / 2 - 0.03, 0, middle + half * height / 4, front)
      knob(k.block, 0.026, 0, middle + half * height / 4, front + 0.018, k.looks.brass)
    }
  },
  "round fluted nightstand": (k) => {
    disk(k.block, k.w * 0.97, k.h - 0.03, k.d * 0.97, 0, (k.h - 0.03) / 2, 0, k.paint)
    disk(k.block, k.w, 0.03, k.d, 0, k.h - 0.015, 0, k.paint)

    for (let n = 0; n < 40; n++) {
      const angle = (n * Math.PI) / 20

      k.block(1, 1, 1, Math.sin(angle) * k.w * 0.485, k.h / 2, Math.cos(angle) * k.d * 0.485, k.paint, new THREE.CylinderGeometry(0.017, 0.017, k.h - 0.07, 8))
    }
  },
  "cane nightstand": (k) => {
    const { front, middle, height } = carcass(k, k.h * 0.28)

    canePanel(k, k.w - 0.03, height - 0.05, 0, middle, front + 0.01)
    knob(k.block, 0.026, 0, middle + height * 0.33, front + 0.028, k.looks.brass)
  },
  "curved dresser": (k) => {
    k.block(k.w * 0.82, 0.09, k.d * 0.72, 0, 0.045, 0, k.looks.dark)
    stadium(k, k.w, k.h - 0.09, k.d, 0.09)

    for (const level of [0.38, 0.69]) {
      k.block(k.w - k.d * 0.8, 0.008, 0.006, 0, k.h * level, k.d / 2 + 0.001, k.looks.dark)
    }

    for (const level of [0.25, 0.54, 0.84]) {
      k.block(k.w * 0.18, 0.018, 0.025, 0, k.h * level, k.d / 2 + 0.012, k.looks.brass)
    }
  },
  "fluted dresser": (k) => {
    const { front, middle, height } = carcass(k, k.h * 0.12)

    across(k.w - 0.03, 2, (x) => {
      for (const row of [-1, 0, 1]) {
        flutes(k, k.w / 2 - 0.04, height / 3 - 0.03, x, middle + row * height / 3, front)
        knob(k.block, 0.026, x, middle + row * height / 3, front + 0.018, k.looks.brass)
      }
    })
  },
  "cane dresser": (k) => {
    const { front, middle, height } = carcass(k, k.h * 0.2)

    across(k.w - 0.02, 3, (x) => {
      canePanel(k, k.w / 3 - 0.03, height - 0.05, x, middle, front + 0.01)
      knob(k.block, 0.024, x, middle + height * 0.36, front + 0.028, k.looks.brass)
    })
  },
  "arched armoire": (k) => {
    k.block(k.w * 0.9, 0.09, k.d * 0.82, 0, 0.045, -0.02, k.looks.dark)
    arch(k, k.w, k.h - 0.09, k.d - 0.03, 0, 0.09, -0.015)

    for (const side of [-1, 1]) {
      k.block(k.w / 2 - 0.05, k.h * 0.6, 0.022, side * k.w / 4, 0.14 + k.h * 0.3, k.d / 2 - 0.004)
      k.block(0.014, 0.22, 0.028, side * 0.045, k.h * 0.45, k.d / 2 + 0.02, k.looks.brass)
    }
  },
  "reeded glass armoire": (k) => {
    armoireBody(k, (w, h, x, y, z) => {
      k.block(w, h, 0.022, x, y, z)
      k.block(w - 0.1, h - 0.1, 0.012, x, y, z + 0.012, k.looks.mirror)
      flutes(k, w - 0.1, h - 0.1, x, y, z + 0.01, k.looks.sheer)
    })
  },
  "cane armoire": (k) => {
    armoireBody(k, (w, h, x, y, z) => {
      canePanel(k, w, h, x, y, z)
    })
  },
  "arched clothes rack": (k) => {
    const x = k.w / 2 - 0.02
    const spring = k.h - Math.min(x, k.h * 0.28)
    const hoop = new THREE.TorusGeometry(1, 0.015 / x, 8, 48, Math.PI).scale(x, k.h - spring, x)

    k.block(1, 1, 1, 0, spring, 0, k.paint, hoop)

    for (const side of [-1, 1]) {
      rod(k.block, [side * x, 0, 0], [side * x, spring, 0], 0.015, k.paint)
      rod(k.block, [side * x, 0.015, -k.d / 2], [side * x, 0.015, k.d / 2], 0.015, k.paint)
    }

    clothesRail(k, spring, x * 2)
  },
  "double clothes rack": (k) => {
    for (const side of [-1, 1]) {
      rod(k.block, [side * (k.w / 2 - 0.02), 0, 0], [side * (k.w / 2 - 0.02), k.h, 0], 0.015, k.paint)
      rod(k.block, [side * (k.w / 2 - 0.02), 0.015, -k.d / 2], [side * (k.w / 2 - 0.02), 0.015, k.d / 2], 0.015, k.paint)
    }

    clothesRail(k, k.h - 0.015, k.w)
    clothesRail(k, k.h * 0.52, k.w)
  },
  "clothes rack with shoe shelf": (k) => {
    for (const side of [-1, 1]) {
      rod(k.block, [side * (k.w / 2 - 0.02), 0, 0], [side * (k.w / 2 - 0.02), k.h, 0], 0.015, k.paint)
    }

    for (const y of [0.08, 0.3]) {
      k.block(k.w, 0.022, k.d, 0, y, 0, k.looks.wood)
    }

    clothesRail(k, k.h - 0.015, k.w)
  },
  "vanity with round mirror": (k) => {
    const top = vanityDesk(k)
    const size = Math.min(k.w * 0.6, k.h - top - 0.04)
    const rim = disk(k.block, size + 0.035, 0.03, size + 0.035, 0, top + 0.02 + size / 2, -k.d / 2 + 0.03, k.looks.brass)
    const glass = disk(k.block, size, 0.04, size, 0, top + 0.02 + size / 2, -k.d / 2 + 0.035, k.looks.mirror)

    rim.rotation.x = glass.rotation.x = Math.PI / 2
  },
  "hollywood vanity": (k) => {
    const top = vanityDesk(k)
    const [w, h] = [k.w * 0.78, k.h - top]
    const z = -k.d / 2 + 0.03

    k.block(w, h, 0.04, 0, top + h / 2, z)
    k.block(w - 0.14, h - 0.14, 0.05, 0, top + h / 2, z, k.looks.mirror)

    across(w - 0.08, 6, (x) => {
      k.block(1, 1, 1, x, k.h - 0.035, z + 0.035, k.looks.bulb, new THREE.SphereGeometry(0.028, 14, 10))
    })

    for (const side of [-1, 1]) {
      for (const level of [0.2, 0.42, 0.64]) {
        k.block(1, 1, 1, side * (w / 2 - 0.035), top + h * level, z + 0.035, k.looks.bulb, new THREE.SphereGeometry(0.028, 14, 10))
      }
    }
  },
  "vanity with folding mirror": (k) => {
    const top = vanityDesk(k)
    const [w, h] = [k.w * 0.34, k.h - top]
    const z = -k.d / 2 + 0.04

    arch(k, w, h, 0.02, 0, top, z, k.looks.brass)
    arch(k, w - 0.03, h - 0.02, 0.03, 0, top + 0.01, z, k.looks.mirror)

    for (const side of [-1, 1]) {
      const x = side * (w + 0.01)

      for (const part of [arch(k, w * 0.9, h * 0.88, 0.02, x, top, z + 0.06, k.looks.brass), arch(k, w * 0.9 - 0.03, h * 0.86, 0.03, x, top + 0.01, z + 0.06, k.looks.mirror)]) {
        part.rotation.y = -side * 0.4
      }
    }
  },
  "vanity stool": (k) => {
    atCorners((side, end) => {
      rod(k.block, [side * (k.w / 2 - 0.05), 0, end * (k.d / 2 - 0.05)], [side * (k.w / 2 - 0.06), k.h - 0.14, end * (k.d / 2 - 0.06)], 0.015, k.looks.brass)
    })

    soft(k, k.w, 0.16, k.d, 0, k.h - 0.08, 0, k.paint, 0.07)
  },
  "skirted vanity stool": (k) => {
    roundSkirt(k, k.w, k.d, k.h - 0.07)
    soft(k, k.w, 0.11, k.d, 0, k.h - 0.055, 0, k.paint, 0.055)
  },
  "tufted vanity bench": (k) => {
    atCorners((side, end) => {
      rod(k.block, [side * (k.w / 2 - 0.06), 0, end * (k.d / 2 - 0.06)], [side * (k.w / 2 - 0.06), k.h - 0.15, end * (k.d / 2 - 0.06)], 0.018, k.looks.wood)
    })

    soft(k, k.w, 0.16, k.d, 0, k.h - 0.08, 0, k.paint, 0.06)

    across(k.w * 0.82, 5, (x) => {
      for (const z of [-k.d * 0.2, k.d * 0.2]) {
        k.block(1, 1, 1, x, k.h, z, k.looks.dark, new THREE.SphereGeometry(0.013, 10, 8))
      }
    })
  },
  "arched standing mirror": (k) => {
    const z = k.d / 2 - 0.03

    arch(k, k.w, k.h, 0.03, 0, 0, z)
    arch(k, k.w - 0.05, k.h - 0.05, 0.04, 0, 0.025, z, k.looks.mirror)
    strut(k)
  },
  "wavy standing mirror": (k) => {
    const z = k.d / 2 - 0.03
    const waves = 7
    const size = k.h / waves

    for (let n = 0; n < waves; n++) {
      for (const side of [-1, 1]) {
        const bump = disk(k.block, size * 1.08, 0.03, size * 1.08, side * (k.w / 2 - size * 0.54), size * (n + 0.5), z, k.paint)

        bump.rotation.x = Math.PI / 2
      }
    }

    k.block(k.w - size, k.h - 0.04, 0.03, 0, k.h / 2, z)
    rounded(k.block, k.w - 0.13, k.h - 0.14, 0.045, 0, k.h / 2, z, 0.02, k.looks.mirror)
    strut(k)
  },
  "oval cheval mirror": (k) => {
    const [w, h] = [k.w - 0.1, k.h * 0.82]
    const y = k.h - h / 2
    const rim = disk(k.block, w, 0.03, h, 0, y, 0, k.paint)
    const glass = disk(k.block, w - 0.05, 0.045, h - 0.05, 0, y, 0, k.looks.mirror)

    rim.rotation.x = glass.rotation.x = Math.PI / 2

    for (const side of [-1, 1]) {
      rod(k.block, [side * (k.w / 2 - 0.025), 0.02, 0], [side * (k.w / 2 - 0.025), y, 0], 0.016, k.paint)
      rod(k.block, [side * (k.w / 2 - 0.025), 0.02, -k.d / 2], [side * (k.w / 2 - 0.025), 0.02, k.d / 2], 0.018, k.paint)
    }

    rod(k.block, [-k.w / 2, y, 0], [k.w / 2, y, 0], 0.01, k.looks.brass)
  },
  "curved end-of-bed bench": (k) => {
    disk(k.block, k.w * 0.82, 0.1, k.d * 0.7, 0, 0.05, 0, k.looks.dark)
    stadium(k, k.w, k.h - 0.18, k.d, 0.1)
    soft(k, k.w - k.d * 0.3, 0.12, k.d * 0.86, 0, k.h - 0.06, 0, k.paint, 0.055)
  },
  "scroll-arm bench": (k) => {
    const seat = k.h * 0.65

    atCorners((side, end) => {
      rod(k.block, [side * (k.w / 2 - 0.08), 0, end * (k.d / 2 - 0.06)], [side * (k.w / 2 - 0.08), seat - 0.14, end * (k.d / 2 - 0.06)], 0.022, k.looks.wood)
    })

    soft(k, k.w - 0.16, 0.16, k.d, 0, seat - 0.08, 0)

    for (const side of [-1, 1]) {
      soft(k, 0.12, k.h - seat + 0.1, k.d, side * (k.w / 2 - 0.08), (k.h + seat - 0.2) / 2, 0)

      const scroll = k.block(1, 1, 1, side * (k.w / 2 - 0.07), k.h - 0.07, 0, k.paint, new THREE.CylinderGeometry(0.08, 0.08, k.d, 20))

      scroll.rotation.x = Math.PI / 2
    }
  },
  "channel-tufted bench": (k) => {
    k.block(k.w * 0.9, 0.06, k.d * 0.8, 0, 0.03, 0, k.looks.brass)
    k.block(k.w, k.h - 0.14, k.d, 0, (k.h - 0.02) / 2, 0)

    across(k.w, 9, (x) => {
      soft(k, k.w / 9, 0.12, k.d, x, k.h - 0.06, 0, k.paint, 0.05)
    })
  },
  "barrel accent chair": (k) => {
    disk(k.block, k.w * 0.7, 0.1, k.d * 0.7, 0, 0.05, 0, k.looks.dark)
    disk(k.block, k.w * 0.92, 0.28, k.d * 0.92, 0, 0.24, 0, k.paint)
    soft(k, k.w * 0.68, 0.14, k.d * 0.7, 0, 0.44, k.d * 0.07, k.paint, 0.06)
    curve(k, k.w * 0.42, k.d * 0.42, Math.PI * 0.42, Math.PI * 1.58, 0.36, k.h - 0.36, k.w * 0.14)
  },
  "cloud accent chair": (k) => {
    soft(k, k.w, 0.34, k.d, 0, 0.19, 0, k.paint, 0.15)
    soft(k, k.w * 0.66, 0.2, k.d * 0.68, 0, 0.42, k.d * 0.12, k.paint, 0.095)
    soft(k, k.w, k.h - 0.3, k.d * 0.34, 0, (k.h + 0.3) / 2, -k.d * 0.33, k.paint, 0.16)

    for (const side of [-1, 1]) {
      soft(k, k.w * 0.26, k.h * 0.5, k.d * 0.78, side * k.w * 0.37, 0.3 + k.h * 0.13, k.d * 0.08, k.paint, 0.12)
    }
  },
  "shell accent chair": (k) => {
    atCorners((side, end) => {
      rod(k.block, [side * k.w * 0.34, 0, end * k.d * 0.33], [side * k.w * 0.28, 0.3, end * k.d * 0.26], 0.016, k.looks.brass)
    })

    soft(k, k.w * 0.84, 0.17, k.d * 0.8, 0, 0.385, k.d * 0.07, k.paint, 0.08)

    for (let n = -3; n <= 3; n++) {
      const height = (k.h - 0.38) * Math.cos(n * 0.3)
      const petal = soft(k, k.w * 0.19, height, 0.1, n * k.w * 0.135, 0.38 + height / 2, -k.d * 0.38 + Math.abs(n) * k.d * 0.055, k.paint, 0.048)

      petal.rotation.y = -n * 0.22
    }
  },
  "pedestal side table": (k) => {
    disk(k.block, k.w * 0.68, 0.04, k.d * 0.68, 0, 0.02, 0, k.paint)
    disk(k.block, k.w * 0.32, k.h - 0.08, k.d * 0.32, 0, k.h / 2, 0, k.paint, 1.3)
    disk(k.block, k.w, 0.04, k.d, 0, k.h - 0.02, 0, k.paint)
  },
  "block side table": (k) => {
    k.block(k.w, k.h, k.d, 0, k.h / 2, 0)
  },
  "mushroom side table": (k) => {
    disk(k.block, k.w * 0.5, k.h * 0.68, k.d * 0.5, 0, k.h * 0.34, 0, k.paint)

    const cap = k.block(1, 1, 1, 0, k.h * 0.64, 0, k.paint, new THREE.SphereGeometry(0.5, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2))

    cap.scale.set(k.w, k.h * 0.72, k.d)
    disk(k.block, k.w, 0.015, k.d, 0, k.h * 0.64, 0, k.paint)
  },
  "round skirted table": (k) => {
    roundSkirt(k, k.w, k.d, k.h - 0.025)
    disk(k.block, k.w, 0.025, k.d, 0, k.h - 0.0125, 0, k.paint)
  },
  "skirted writing table": (k) => {
    squareSkirt(k, k.h - 0.025)
    k.block(k.w, 0.025, k.d, 0, k.h - 0.0125, 0)
  },
  "scalloped skirted table": (k) => {
    const hem = k.h * 0.36

    k.block(k.w - 0.02, hem, k.d - 0.02, 0, k.h - hem / 2, 0)

    atCorners((side, end) => {
      rod(k.block, [side * (k.w / 2 - 0.05), 0, end * (k.d / 2 - 0.05)], [side * (k.w / 2 - 0.05), k.h - hem, end * (k.d / 2 - 0.05)], 0.018, k.looks.wood)
    })

    across(k.w, Math.round(k.w / 0.12), (x) => {
      for (const end of [-1, 1]) {
        const scallop = disk(k.block, 0.12, 0.012, 0.12, x, k.h - hem, end * (k.d / 2 - 0.012), k.paint)

        scallop.rotation.x = Math.PI / 2
      }
    })
  },
  "arched folding screen": (k) => {
    screen(k, (part) => {
      arch(part, part.w, part.h, 0.025, 0, 0, 0)
    })
  },
  "slatted room divider": (k) => {
    for (const y of [0.03, k.h - 0.03]) {
      k.block(k.w, 0.06, k.d * 0.45, 0, y, 0)
    }

    across(k.w, Math.round(k.w / 0.09), (x) => {
      k.block(0.04, k.h - 0.12, k.d * 0.4, x, k.h / 2, 0)
    })

    for (const side of [-1, 1]) {
      k.block(0.07, 0.03, k.d, side * (k.w / 2 - 0.1), 0.015, 0)
    }
  },
  "rattan folding screen": (k) => {
    screen(k, (part) => {
      part.block(part.w, part.h - 0.08, 0.022, 0, part.h / 2 + 0.04, 0)
      part.block(part.w - 0.09, part.h - 0.19, 0.032, 0, part.h / 2 + 0.04, 0, part.looks.cane)
    })
  },
  "pet bed": (k) => {
    soft(k, k.w, k.h * 0.45, k.d, 0, k.h * 0.225, 0, k.paint, 0.05)
    soft(k, k.w * 0.72, k.h * 0.3, k.d * 0.68, 0, k.h * 0.58, k.d * 0.04, k.looks.linen, 0.04)
    curve(k, k.w * 0.42, k.d * 0.4, Math.PI * 0.3, Math.PI * 1.7, k.h * 0.35, k.h * 0.65, Math.min(k.w, k.d) * 0.17)
  },
  "pet sofa bed": (k) => {
    atCorners((side, end) => {
      rod(k.block, [side * (k.w / 2 - 0.06), 0, end * (k.d / 2 - 0.06)], [side * (k.w / 2 - 0.06), 0.09, end * (k.d / 2 - 0.06)], 0.018, k.looks.wood)
    })

    soft(k, k.w, 0.13, k.d, 0, 0.155, 0)
    soft(k, k.w * 0.74, 0.08, k.d * 0.72, 0, 0.26, k.d * 0.1, k.looks.linen)
    soft(k, k.w, k.h - 0.2, k.d * 0.2, 0, (k.h + 0.2) / 2, -k.d * 0.4)

    for (const side of [-1, 1]) {
      soft(k, k.w * 0.12, k.h * 0.4, k.d, side * k.w * 0.44, 0.22 + k.h * 0.2, 0)
    }
  },
  "pet bed with hood": (k) => {
    disk(k.block, k.w, 0.06, k.d, 0, 0.03, 0, k.paint)
    disk(k.block, k.w * 0.78, 0.09, k.d * 0.78, 0, 0.1, 0, k.looks.linen)

    const hood = new THREE.MeshStandardMaterial({ color: (k.paint as THREE.MeshStandardMaterial).color, roughness: 0.95, side: THREE.DoubleSide })
    const dome = k.block(1, 1, 1, 0, 0.06, 0, hood, new THREE.SphereGeometry(0.5, 40, 20, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI / 2))

    dome.scale.set(k.w, (k.h - 0.06) * 2, k.d)
  },
}

/**
 * Whether a catalog label has one of the trending products' constructions (these have no construction presets).
 * @param label - The variant's label, in any letter case.
 */
export function hasExtraModel(label: string) {
  const key = label.toLowerCase()

  return Object.hasOwn(constructions, key) || Object.hasOwn(roomExtras, key)
}

/**
 * Models a trending product by its catalog label, in its style.
 * @param block - Adds a part to the object's group.
 * @param item - The object.
 * @param size - Its size in metres.
 * @param paint - Its material in its color.
 * @returns Whether the label is one of these and was drawn.
 */
export function extraModel(block: Block, item: Pick<PlanItem, "label" | "color" | "style">, size: Size, paint: THREE.Material) {
  if (!hasExtraModel(item.label)) {
    return false
  }

  const label = item.label.toLowerCase()
  const kit: Kit = { ...size, block, paint, looks: extraLooks(item.color) }
  const room = roomExtras[label]

  if (room) {
    room.draw(styledKit(kit, room.stands === "finished", room.stands === "legged", item.style, room.plinth))
  } else {
    constructions[label](styledKit(kit, finished.has(label), legged.has(label), item.style))
  }

  return true
}

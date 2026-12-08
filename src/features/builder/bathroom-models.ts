import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { BUILDER, ITEM_FORM, ITEM_SHAPE } from "@/lib/constants"
import type { PlanItem, RoomFittings } from "./api"
import { basinModel, type Block } from "./cabinet-3d"
import { catalogDesign } from "./catalog-designs"
import { shade } from "./floor-texture"

type Size = { w: number; d: number; h: number }
type Product = Pick<PlanItem, "label" | "shape" | "form" | "style" | "color">
type Looks = { paint: THREE.Material; dark: THREE.Material; metal: THREE.Material; black: THREE.Material; white: THREE.Material; glass: THREE.Material }

/** The materials the bathroom constructions share, for a product of a color. */
function looksFor(color: string, paint: THREE.Material): Looks {
  return {
    paint,
    dark: new THREE.MeshStandardMaterial({ color: shade(color, 0.66), roughness: 0.7 }),
    metal: new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, metalness: 0.75, roughness: 0.28 }),
    black: new THREE.MeshStandardMaterial({ color: "#262829", metalness: 0.45, roughness: 0.4 }),
    white: new THREE.MeshStandardMaterial({ color: BUILDER.scene.fittings.bowl, roughness: 0.22 }),
    glass: new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, depthWrite: false }),
  }
}

/** A box with rounded edges. */
function rounded(block: Block, w: number, h: number, d: number, x: number, y: number, z: number, radius: number, look: THREE.Material) {
  return block(w, h, d, x, y, z, look, new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2, h / 2, d / 2)))
}

/** A round bar from one point to another. */
function rod(block: Block, from: [number, number, number], to: [number, number, number], radius: number, look: THREE.Material) {
  const start = new THREE.Vector3(...from)
  const axis = new THREE.Vector3(...to).sub(start)
  const middle = start.addScaledVector(axis, 0.5)
  const bar = block(1, 1, 1, middle.x, middle.y, middle.z, look, new THREE.CylinderGeometry(radius, radius, axis.length(), 12))

  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())

  return bar
}

/** An upright cylinder or cone, stretched to an ellipse when its sides differ. */
function disk(block: Block, w: number, h: number, d: number, x: number, y: number, z: number, look: THREE.Material, taper = 1) {
  const mesh = block(1, 1, 1, x, y, z, look, new THREE.CylinderGeometry(0.5, 0.5 * taper, 1, 36))

  mesh.scale.set(w, h, d)

  return mesh
}

/** The outline of a rectangle with rounded corners, in the floor plane. */
function outline<T extends THREE.Path>(path: T, w: number, d: number, radius: number): T {
  const [x, y, r] = [w / 2, d / 2, Math.min(radius, w / 2, d / 2)]

  path.moveTo(-x + r, -y)
  path.lineTo(x - r, -y)
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  path.lineTo(x, y - r)
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  path.lineTo(-x + r, y)
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  path.lineTo(-x, -y + r)
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)

  return path
}

/** An outline in the floor plane raised from `bottom` to a height. */
function raised(block: Block, shape: THREE.Shape, bottom: number, height: number, look: THREE.Material) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2)

  return block(1, 1, 1, 0, bottom, 0, look, geometry)
}

/** A hollow rounded wall standing from `bottom`, such as a tub's side or a tray's lip. */
function ring(block: Block, w: number, d: number, radius: number, wall: number, bottom: number, height: number, look: THREE.Material) {
  const shape = outline(new THREE.Shape(), w, d, radius)

  shape.holes.push(outline(new THREE.Path(), w - 2 * wall, d - 2 * wall, Math.max(0.01, radius - wall)))

  return raised(block, shape, bottom, height, look)
}

/** A flat rounded slab standing from `bottom`. */
function slab(block: Block, w: number, d: number, radius: number, bottom: number, height: number, look: THREE.Material) {
  return raised(block, outline(new THREE.Shape(), w, d, radius), bottom, height, look)
}

/** The raised end of a slipper bath: its left end swept up from the rim, highest in the middle. */
function raisedEnd(block: Block, w: number, d: number, h: number, paint: THREE.Material) {
  const radius = Math.min(d * 0.46, w / 2)
  const steps = 32
  const points: number[] = []
  const faces: number[] = []
  const look = (paint as THREE.MeshStandardMaterial).clone()

  look.side = THREE.DoubleSide
  look.color.multiplyScalar(0.68)

  for (let step = 0; step <= steps; step++) {
    const turn = Math.PI / 2 + (Math.PI * step) / steps
    const [x, z] = [-w / 2 + radius + radius * Math.cos(turn), (d / 2) * Math.sin(turn)]
    const rise = h * 0.34 * Math.sin((Math.PI * step) / steps) ** 2

    points.push(x, h - 0.02, z, x - rise * 0.35, h + rise, z * 0.94)

    if (step > 0) {
      const at = step * 2

      faces.push(at - 2, at, at - 1, at - 1, at, at + 1)
    }
  }

  const shape = new THREE.BufferGeometry()
  const edge = new THREE.CatmullRomCurve3(Array.from({ length: steps + 1 }, (_, step) => new THREE.Vector3().fromArray(points, step * 6 + 3)))

  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  block(1, 1, 1, 0, 0, 0, look, shape)
  block(1, 1, 1, 0, 0, 0, paint, new THREE.TubeGeometry(edge, steps, 0.022, 10))
}

/** A bath: its shell, the hollow inside it, its feet or skirt and its filler tap. */
function tub(block: Block, { w, h, d }: Size, index: number, looks: Looks) {
  const { paint, dark, metal, white } = looks
  const radius = index === 2 || index === 3 ? Math.min(w, d) * 0.07 : d * 0.46
  const foot = index === 0 ? h * 0.22 : 0
  const rim = Math.min(0.035, h * 0.07)
  const wall = index === 3 ? 0.035 : 0.075
  const top = h - rim
  const body = top - foot
  const skirt = index === 4 ? new THREE.MeshStandardMaterial({ color: "#B8864B", roughness: 0.6 }) : paint

  slab(block, w * 0.97 - wall, d * 0.95 - wall, radius, foot, body * 0.3, paint)
  ring(block, w * 0.97, d * 0.95, radius, wall, foot, body, paint)
  ring(block, w, d, radius, wall + 0.015, top, rim, index === 4 ? skirt : white)
  slab(block, w - 2 * wall - 0.02, d - 2 * wall - 0.02, radius, foot + body * 0.3, 0.008, white)

  if (index === 0) {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        rod(block, [side * w * 0.31, foot + 0.04, end * d * 0.27], [side * w * 0.36, 0.035, end * d * 0.35], 0.027, metal)
        block(1, 1, 1, side * w * 0.36, 0.03, end * d * 0.35, metal, new THREE.SphereGeometry(0.034, 12, 8))
      }
    }
  } else if (index === 1) {
    raisedEnd(block, w, d, h, paint)
  } else if (index === 2) {
    for (let panel = 0; panel < 3; panel++) {
      const x = w * (-0.29 + panel * 0.29)

      for (const side of [-1, 1]) {
        block(w * 0.25, 0.022, 0.018, x, top * (0.52 + side * 0.34), d / 2 - 0.012, dark)
        block(0.022, top * 0.68, 0.018, x + side * w * 0.115, top * 0.52, d / 2 - 0.012, dark)
      }
    }
    block(w, 0.07, 0.012, 0, 0.035, d / 2 - 0.012, dark)
  } else if (index === 4) {
    const slats = Math.round(w / 0.07)

    for (let slat = 0; slat < slats; slat++) {
      const x = -w * 0.43 + (w * 0.86 * slat) / (slats - 1)

      rounded(block, (w * 0.86) / slats * 0.7, top, 0.022, x, top / 2, d / 2 - 0.008, 0.008, skirt)
    }
  }

  const x = index === 1 ? w * 0.3 : 0
  const reach = h + 0.13

  rod(block, [x, h - 0.01, -d * 0.43], [x, reach, -d * 0.43], 0.016, metal)
  rod(block, [x, reach, -d * 0.43], [x, reach, -d * 0.27], 0.014, metal)

  for (const side of [-1, 1]) {
    disk(block, 0.045, 0.045, 0.045, x + side * 0.09, h + 0.02, -d * 0.43, metal)
  }
}

/** A shower tray: its floor, drain and edge, within its few centimetres. */
function tray(block: Block, { w, h, d }: Size, index: number, looks: Looks) {
  const { paint, dark, metal, black } = looks

  if (index === 2) {
    const slats = Math.max(5, Math.round(d / 0.09))
    const timber = new THREE.MeshStandardMaterial({ color: "#B8864B", roughness: 0.62 })

    block(w, h * 0.45, d, 0, h * 0.225, 0, black)
    ring(block, w, d, 0.02, 0.035, 0, h, paint)

    for (let slat = 0; slat < slats; slat++) {
      block(w - 0.1, h * 0.4, (d - 0.1) / slats * 0.72, 0, h * 0.75, -(d - 0.1) / 2 + ((d - 0.1) * (slat + 0.5)) / slats, timber)
    }

    return
  }

  block(w, h * 0.7, d, 0, h * 0.35, 0, paint)

  if (index === 0) {
    block(w * 0.8, 0.006, 0.075, 0, h * 0.7 + 0.003, -d / 2 + 0.1, black)
    block(w * 0.76, 0.003, 0.022, 0, h * 0.7 + 0.007, -d / 2 + 0.1, metal)
  } else if (index === 1) {
    ring(block, w, d, 0.06, 0.045, h * 0.7, h * 0.3, paint)
    disk(block, 0.14, 0.008, 0.14, 0, h * 0.7 + 0.004, 0, metal)
    disk(block, 0.07, 0.006, 0.07, 0, h * 0.7 + 0.01, 0, black)
  } else if (index === 3) {
    const ridges = Math.max(6, Math.round(w / 0.075))

    for (let ridge = 0; ridge < ridges; ridge++) {
      block(0.022, 0.008, d * 0.72, -w * 0.4 + (w * 0.8 * ridge) / (ridges - 1), h * 0.7 + 0.004, d * 0.08, dark)
    }
    block(w * 0.8, 0.008, 0.06, 0, h * 0.7 + 0.004, -d * 0.39, metal)
  } else {
    ring(block, w, d, 0.015, 0.07, h * 0.7, h * 0.9, paint)
    block(0.13, 0.008, 0.13, w * 0.3, h * 0.7 + 0.004, -d * 0.28, metal)
  }
}

/** A shower's glass on its tray: a screen along part of the front, or glass on the front and right. */
function glassShower(block: Block, item: Product, { w, h, d }: Size, index: number, looks: Looks) {
  const { paint, metal, black, glass } = looks
  const trayHeight = 0.05
  const screen = item.form === ITEM_FORM.GlassScreen
  const front = screen ? w * 0.6 : w
  const pane = h - trayHeight
  const middle = trayHeight + pane / 2
  const frame = index === 1 ? black : metal
  const bar = index === 1 ? 0.022 : 0.032

  /** Adds one pane and its fittings: along the front (x) or down the right side (z). */
  const panel = (span: number, centre: number, side: boolean) => {
    const place = (length: number, height: number, thick: number, along: number, y: number, look: THREE.Material, out = 0) => {
      if (side) {
        return block(thick, height, length, w / 2 - 0.015 + out, y, along, look)
      }

      return block(length, height, thick, along, y, d / 2 - 0.015 + out, look)
    }

    place(span, pane, 0.008, centre, middle, glass).castShadow = false

    if (index === 1 || index === 2) {
      for (const y of [trayHeight + bar / 2, h - bar / 2]) {
        place(span, bar, bar, centre, y, frame)
      }
      for (const end of [-1, 1]) {
        place(bar, pane, bar, centre + end * (span - bar) / 2, middle, frame)
      }
    }

    if (index === 1) {
      const columns = Math.max(2, Math.round(span / 0.35))

      for (let column = 1; column < columns; column++) {
        place(0.016, pane, 0.016, centre - span / 2 + (span * column) / columns, middle, frame)
      }
      for (let row = 1; row < 4; row++) {
        place(span, 0.016, 0.016, centre, trayHeight + (pane * row) / 4, frame)
      }
    } else if (index === 3) {
      const reeds = Math.round(span / 0.045)

      for (let reed = 0; reed < reeds; reed++) {
        place(0.014, pane * 0.98, 0.016, centre - span / 2 + (span * (reed + 0.5)) / reeds, middle, glass).castShadow = false
      }
      place(span, 0.025, 0.025, centre, h - 0.012, metal)
    } else if (index === 0 || index === 4) {
      for (const y of [h * 0.18, h * 0.82]) {
        place(0.06, 0.05, 0.03, centre - (side ? -1 : 1) * (span / 2 - 0.03), y, metal)
      }
      place(0.018, pane * 0.2, 0.018, centre + (side ? -1 : 1) * span * 0.34, h * 0.53, metal, 0.03)
    }
  }

  rounded(block, w, trayHeight, d, 0, trayHeight / 2, 0, 0.012, paint)
  panel(front, -w / 2 + front / 2, false)

  if (!screen) {
    panel(d - 0.02, 0, true)
  }

  if (index === 0 || index === 4) {
    rod(block, [-w / 2 + front - 0.02, h - 0.03, d / 2 - 0.015], [-w / 2 + front - 0.02, h - 0.03, -d / 2 + 0.01], 0.011, metal)
  }

  if (index === 4) {
    const x = screen ? -w * 0.2 : 0

    rod(block, [x, h * 0.45, -d / 2 + 0.03], [x, h * 0.99, -d / 2 + 0.03], 0.014, metal)
    rod(block, [x, h * 0.98, -d / 2 + 0.03], [x, h * 0.98, -d / 2 + 0.32], 0.012, metal)
    disk(block, 0.28, 0.022, 0.28, x, h * 0.955, -d / 2 + 0.32, metal)
    disk(block, 0.1, 0.045, 0.1, x, h * 0.55, -d / 2 + 0.04, metal)
  }
}

/** A toilet: its pan and seat, with a cistern behind unless it is concealed in the wall. */
function toilet(block: Block, item: Product, { w, h, d }: Size, index: number, looks: Looks) {
  const { paint, dark, metal, black } = looks
  const hung = /wall-hung/i.test(item.label)
  const cistern = hung ? 0 : d * 0.27
  const seat = hung ? h * 0.9 : Math.min(0.42, h * 0.56)
  const floor = hung ? h * 0.22 : 0
  const length = d - cistern
  const z = -d / 2 + cistern + length / 2
  const width = w * 0.94
  const square = index === 2
  const skirted = index === 1 || index === 4 || /back-to-wall/i.test(item.label)

  /** Adds a part of the pan: squared off, or an ellipse. */
  const bowl = (bw: number, bh: number, bd: number, y: number, offset: number, look: THREE.Material, taper = 1) => {
    if (square) {
      return rounded(block, bw, bh, bd, 0, y, offset, bw * 0.12, look)
    }

    return disk(block, bw, bh, bd, 0, y, offset, look, taper)
  }

  if (skirted) {
    rounded(block, width * 0.9, seat - floor - 0.03, length * 0.55, 0, (seat + floor - 0.03) / 2, z - length * 0.2, 0.03, paint)
    bowl(width * 0.9, seat - floor - 0.03, length * 0.75, (seat + floor - 0.03) / 2, z + length * 0.1, paint, 0.88)
  } else {
    bowl(width, (seat - floor) * 0.45, length * 0.94, seat - 0.03 - (seat - floor) * 0.225, z, paint, 0.62)
    rounded(block, width * 0.48, (seat - floor) * 0.6, length * 0.52, 0, floor + (seat - floor) * 0.3, z - length * 0.16, 0.045, paint)
  }

  const lid = index === 3 ? 0.018 : 0.032

  bowl(width * 0.98, 0.016, length * 0.95, seat - 0.022, z + length * 0.015, index === 3 ? black : dark)
  bowl(width, lid, length * 0.97, seat - 0.014 + lid / 2, z + length * 0.015, paint)

  if (cistern > 0) {
    const tall = h - seat
    const tank = index === 3 ? cistern * 0.68 : cistern
    const tankWidth = index === 2 ? w : w * 0.96

    if (index === 1) {
      rounded(block, tankWidth, h, tank, 0, h / 2, -d / 2 + tank / 2, 0.045, paint)
    } else {
      rounded(block, tankWidth, tall, tank, 0, seat + tall / 2, -d / 2 + tank / 2, index === 2 ? 0.01 : 0.05, paint)
      rounded(block, width * 0.7, seat - 0.03, tank * 0.8, 0, (seat - 0.03) / 2, -d / 2 + tank / 2, 0.03, paint)
    }

    if (index === 0) {
      rounded(block, tankWidth + 0.015, 0.035, tank + 0.015, 0, h - 0.0175, -d / 2 + tank / 2, 0.012, paint)
      rod(block, [-w * 0.4, h * 0.88, -d / 2 + tank], [-w * 0.27, h * 0.88, -d / 2 + tank + 0.025], 0.012, metal)
    } else {
      disk(block, 0.065, 0.012, 0.065, 0, h + 0.004, -d / 2 + tank / 2, metal)
    }
  }

  if (index === 4) {
    rounded(block, w * 0.96, 0.07, length * 0.2, 0, seat + 0.035, z - length * 0.38, 0.025, paint)
    rounded(block, 0.035, 0.035, length * 0.4, w / 2, seat, z - length * 0.12, 0.01, dark)

    for (let button = 0; button < 3; button++) {
      block(0.01, 0.008, 0.025, w / 2 + 0.017, seat + 0.012, z - length * (0.2 - button * 0.08), black)
    }
  }
}

/** A vanity: its cabinet or frame, fronts, pulls, worktop and basins. */
function vanity(block: Block, item: Product, { w, h, d }: Size, index: number, looks: Looks, fittings?: RoomFittings) {
  const { paint, dark, metal } = looks
  const hung = /wall-hung/i.test(item.label)
  const top = 0.035
  const lift = hung ? h * 0.2 : index === 4 ? h * 0.33 : index === 3 ? h * 0.12 : 0.08
  const body = h - top - lift
  const middle = lift + body / 2
  const bays = w >= 1.1 ? 2 : 1
  const bay = w / bays
  const front = d / 2 - 0.012
  const stone = new THREE.MeshStandardMaterial({ color: BUILDER.scene.fittings.bowl, roughness: 0.28 })

  block(w, top, d, 0, h - top / 2, 0, stone)

  if (!hung && index !== 4) {
    for (const x of [-w / 2 + 0.035, w / 2 - 0.035]) {
      for (const z of [-d / 2 + 0.035, d / 2 - 0.05]) {
        block(0.045, lift, 0.045, x, lift / 2, z, index === 3 ? paint : dark)
      }
    }
  }

  if (index === 3) {
    const drawer = body * 0.32

    block(w, drawer, d - 0.02, 0, h - top - drawer / 2, -0.01, paint)
    block(w - 0.05, 0.03, d - 0.05, 0, lift + 0.015, -0.01, paint)

    for (const x of [-w / 2 + 0.025, w / 2 - 0.025]) {
      for (const z of [-d / 2 + 0.025, d / 2 - 0.035]) {
        block(0.04, body, 0.04, x, middle, z, paint)
      }
    }
    for (let n = 0; n < bays; n++) {
      const x = -w / 2 + bay * (n + 0.5)

      block(bay * 0.35, 0.014, 0.025, x, h - top - drawer / 2, d / 2, metal)
      rounded(block, bay * 0.55, 0.09, d * 0.55, x, lift + 0.075, -0.02, 0.04, stone)
    }
  } else {
    block(w, body, d - 0.03, 0, middle, -0.015, dark)

    for (let n = 0; n < bays; n++) {
      const x = -w / 2 + bay * (n + 0.5)

      if (index === 0) {
        for (const row of [-1, 1]) {
          block(bay - 0.012, body / 2 - 0.008, 0.024, x, middle + (row * body) / 4, front, paint)
          block(bay * 0.5, 0.016, 0.025, x, middle + (row * body) / 4 + body * 0.14, front + 0.026, metal)
        }
      } else if (index === 1) {
        for (const side of [-1, 1]) {
          const door = bay / 2 - 0.008
          const dx = x + (side * bay) / 4

          block(door, body - 0.008, 0.018, dx, middle, front - 0.004, paint)

          for (const edge of [-1, 1]) {
            block(door, 0.05, 0.014, dx, middle + edge * (body / 2 - 0.029), front + 0.01, paint)
            block(0.05, body - 0.108, 0.014, dx + edge * (door / 2 - 0.025), middle, front + 0.01, paint)
          }
          block(1, 1, 1, x + side * 0.045, middle + body * 0.15, front + 0.032, metal, new THREE.SphereGeometry(0.018, 12, 8))
        }
      } else if (index === 2) {
        const ribs = Math.max(6, Math.round(bay / 0.038))

        for (let rib = 0; rib < ribs; rib++) {
          rod(block, [x - bay / 2 + (bay * (rib + 0.5)) / ribs, lift + 0.004, front], [x - bay / 2 + (bay * (rib + 0.5)) / ribs, h - top - 0.004, front],
            (bay / ribs) * 0.46, paint)
        }
        block(0.014, body * 0.3, 0.03, x + bay * 0.42, middle + body * 0.18, front + 0.025, metal)
      } else {
        block(bay - 0.012, body - 0.055, 0.024, x, middle - 0.027, front, paint)
        block(bay - 0.012, 0.012, 0.012, x, h - top - 0.012, front + 0.008, paint)
      }
    }
  }

  if (fittings) {
    basinModel(block, { width: w, depth: d, top: h }, fittings)
  }
}

/** A towel radiator standing against the wall, with a towel folded over one bar. */
function towelRail(block: Block, { w, h, d }: Size, index: number, looks: Looks) {
  const { paint } = looks
  const pipe = Math.min(0.018, d * 0.2)
  const x = w / 2 - pipe * 1.4
  const towel = new THREE.MeshStandardMaterial({ color: BUILDER.scene.linen, roughness: 0.96 })
  let folded = h * 0.76

  if (index === 3) {
    rounded(block, w, h * 0.94, d * 0.45, 0, h * 0.53, -d * 0.2, 0.012, paint)
    rod(block, [-w * 0.44, folded, d * 0.35], [w * 0.44, folded, d * 0.35], pipe * 0.7, looks.metal)

    for (const side of [-1, 1]) {
      rod(block, [side * w * 0.42, folded, -d * 0.1], [side * w * 0.42, folded, d * 0.35], pipe * 0.6, looks.metal)
    }
  } else if (index === 4) {
    const tubes = Math.max(4, Math.round(w / 0.09))

    for (let tube = 0; tube < tubes; tube++) {
      const at = -x + (2 * x * tube) / (tubes - 1)

      rod(block, [at, h * 0.04, 0], [at, h * 0.97, 0], pipe * 1.1, paint)
    }
    for (const y of [h * 0.08, h * 0.93]) {
      rod(block, [-w / 2, y, -pipe], [w / 2, y, -pipe], pipe * 1.3, paint)
    }
    folded = h * 0.93
  } else {
    const bars = Math.max(5, Math.round(h / 0.14))
    const group = index === 2 ? 3 : 99

    for (const side of [-1, 1]) {
      if (index === 2) {
        block(pipe * 2.2, h, pipe * 1.8, side * x, h / 2, -d * 0.1, paint)
      } else {
        rod(block, [side * x, 0, -d * 0.1], [side * x, h, -d * 0.1], pipe * 1.25, paint)
      }
    }
    for (let bar = 0; bar < bars; bar++) {
      const y = h * 0.08 + (h * 0.88 * bar) / (bars - 1)

      if (bar % (group + 1) === group) {
        continue
      }

      if (index === 1) {
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-x, y, -d * 0.1), new THREE.Vector3(0, y, d * 1.1), new THREE.Vector3(x, y, -d * 0.1))

        block(1, 1, 1, 0, 0, 0, paint, new THREE.TubeGeometry(curve, 24, pipe * 0.75, 10))
      } else if (index === 2) {
        block(2 * x, pipe * 2.6, pipe * 0.9, 0, y, d * 0.12, paint)
      } else {
        rod(block, [-x, y, -d * 0.1], [x, y, -d * 0.1], pipe * 0.8, paint)
      }
    }
  }

  const drop = Math.min(0.36, h * 0.26)

  rounded(block, w * 0.46, drop, d * 0.32, -w * 0.1, folded - drop / 2, index === 1 ? d * 0.55 : index === 3 ? d * 0.37 : d * 0.14, 0.012, towel)
}

/** A towel ladder leaning from the floor up to the wall; `z` runs out from the wall. */
function ladder(block: Block, { w, h, d, bottom }: Size & { bottom: number }, index: number, looks: Looks) {
  const { paint, metal } = looks
  const foot = d * 0.92
  const head = d * 0.14
  const rail = Math.min(0.018, w * 0.05)
  const narrow = index === 1 ? 0.64 : 1
  const rungs = index === 3 ? 4 : 5
  const towel = new THREE.MeshStandardMaterial({ color: BUILDER.scene.linen, roughness: 0.96 })

  for (const side of [-1, 1]) {
    rod(block, [side * (w / 2 - rail), bottom, foot], [side * (w / 2 - rail) * narrow, bottom + h, head], rail, paint)
  }
  for (let rung = 0; rung < rungs; rung++) {
    const share = (rung + 0.7) / (rungs + 0.3)
    const y = bottom + h * share
    const z = foot + (head - foot) * share
    const span = (w / 2 - rail) * (1 - (1 - narrow) * share)

    if (index === 3) {
      block(span * 2, 0.065, 0.018, 0, y, z, paint)
    } else if (index === 2 && rung % 2 === 0) {
      block(span * 2, 0.018, d * 0.6, 0, y, z, paint)
      rounded(block, w * 0.42, 0.07, d * 0.45, 0, y + 0.044, z, 0.03, towel)
    } else {
      rod(block, [-span, y, z], [span, y, z], rail * 0.7, index === 4 ? metal : paint)
    }

    if (index === 4) {
      for (const hook of [-0.45, 0.45]) {
        rod(block, [span * hook, y, z], [span * hook, y - 0.06, z + 0.02], 0.006, metal)
      }
    }
  }

  const share = (rungs - 0.3) / (rungs + 0.3)

  rounded(block, w * 0.5, h * 0.2, 0.03, 0, bottom + h * share - h * 0.09, foot + (head - foot) * share + 0.02, 0.012, towel)
}

/** A mirrored wall cabinet: its carcass, mirror doors and any shelf, frame or light. */
function mirrorCabinet(block: Block, item: Product, { w, h, d, bottom }: Size & { bottom: number }, index: number, looks: Looks) {
  const { paint, dark } = looks
  const mirror = new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, emissive: BUILDER.scene.glass, emissiveIntensity: 0.3, roughness: 0.05, metalness: 0.6 })
  const niche = index === 2 ? h * 0.24 : 0
  const arch = index === 4
  const doors = index === 1 ? 3 : 2
  const frame = index === 3 ? 0.045 : 0.008
  const span = (w - 2 * frame) / doors
  const tall = h - niche - 2 * frame
  const y = bottom + niche + (h - niche) / 2
  /** Adds the light strip of a lit cabinet, `height` above its bottom. */
  const lamp = (height: number) => {
    if (/\blit\b/i.test(item.label)) {
      const light = new THREE.MeshStandardMaterial({ color: "#FFF4DC", emissive: "#FFF4DC", emissiveIntensity: 0.9 })

      block(w * 0.94, 0.018, 0.008, 0, bottom + height, d + 0.008, light)
    }
  }

  if (arch) {
    for (let n = 0; n < doors; n++) {
      const x = -w / 2 + (w / doors) * (n + 0.5)
      const half = w / doors / 2 - 0.004
      const spring = h - half
      const curve = (inset: number) => {
        const shape = new THREE.Shape()

        shape.moveTo(-half + inset, inset)
        shape.lineTo(half - inset, inset)
        shape.lineTo(half - inset, spring)
        shape.absarc(0, spring, half - inset, 0, Math.PI, false)

        return shape
      }

      block(w / doors, h, d, x, bottom, 0, paint, new THREE.ExtrudeGeometry(curve(0), { depth: d, bevelEnabled: false }))
      block(w / doors, h, 0.004, x, bottom, d + 0.003, mirror, new THREE.ShapeGeometry(curve(0.018), 24))
    }
    lamp(h * 0.06)

    return
  }

  block(w, h - niche, d - 0.016, 0, y, (d - 0.016) / 2, paint)

  for (let n = 0; n < doors; n++) {
    const x = -w / 2 + frame + span * (n + 0.5)

    block(span - 0.006, tall, 0.012, x, y, d - 0.008, mirror)

    if (index === 3) {
      block(0.014, 0.09, 0.016, x + (n === 0 ? 1 : -1) * (span / 2 - 0.035), y, d + 0.006, dark)
    }
  }
  if (index === 3) {
    for (const side of [-1, 1]) {
      block(frame, h, 0.03, side * (w - frame) / 2, y, d - 0.012, paint)
      block(w - 2 * frame, frame, 0.03, 0, y + side * (h - frame) / 2, d - 0.012, paint)
    }
    block(w + 0.03, 0.028, d + 0.03, 0, bottom + h + 0.014, (d + 0.03) / 2, paint)
  }
  if (niche > 0) {
    block(w, niche, 0.016, 0, bottom + niche / 2, 0.008, dark)
    block(w, 0.022, d, 0, bottom + 0.011, d / 2, paint)

    for (const side of [-1, 1]) {
      block(0.022, niche, d, side * (w / 2 - 0.011), bottom + niche / 2, d / 2, paint)
    }
    for (let bottle = 0; bottle < 3; bottle++) {
      disk(block, 0.05, niche * (0.45 + bottle * 0.1), 0.05, -w * 0.25 + bottle * 0.075, bottom + 0.022 + niche * (0.225 + bottle * 0.05), d * 0.55, looks.white)
    }
  }
  lamp(h - 0.035)
}

/** The storage drawer a washer or the stacked pair can stand on. */
function pedestal(block: Block, { w, d }: Size, base: number, floor: number, looks: Looks) {
  rounded(block, w, base - 0.008, d, 0, floor + base / 2, 0, 0.012, looks.paint)
  block(w * 0.9, base * 0.72, 0.006, 0, floor + base / 2, d / 2 + 0.001, looks.dark)
  block(w * 0.84, base * 0.66, 0.012, 0, floor + base / 2, d / 2 + 0.006, looks.paint)
  block(w * 0.4, 0.018, 0.025, 0, floor + base * 0.68, d / 2 + 0.022, looks.metal)
}

/** A washer or dryer front: control panel and door, or a furniture panel over it. */
function laundryFront(block: Block, { w, d, h }: Size, index: number, dryer: boolean, floor: number, looks: Looks) {
  const { paint, dark, metal, black, white } = looks
  const front = d / 2
  const glass = new THREE.MeshStandardMaterial({ color: dryer ? "#5B666B" : "#283136", metalness: 0.48, roughness: 0.19 })
  const base = index === 3 ? h * 0.24 : 0
  const body = h - base
  const bottom = floor + base

  rounded(block, w, body - 0.006, d - 0.02, 0, bottom + body / 2, -0.01, 0.018, paint)

  if (base > 0) {
    pedestal(block, { w, d, h }, base, floor, looks)
  }

  if (index === 4) {
    block(w * 0.97, body * 0.84, 0.022, 0, bottom + body * 0.54, front - 0.006, paint)
    block(w * 0.5, 0.018, 0.028, 0, bottom + body * 0.88, front + 0.02, metal)
    block(w * 0.97, body * 0.09, 0.012, 0, bottom + body * 0.055, front - 0.012, black)

    return
  }

  const panel = index === 2 ? body * 0.17 : body * 0.12
  const y = bottom + body - panel / 2 - 0.02

  block(w * 0.94, panel, 0.012, 0, y, front - 0.006, index === 2 ? black : white)

  if (index === 2) {
    block(w * 0.28, panel * 0.55, 0.004, 0, y, front + 0.002, glass)
  } else {
    block(w * 0.28, panel * 0.7, 0.005, -w * 0.3, y, front + 0.002, dark)
    disk(block, panel * 0.65, 0.025, panel * 0.65, w * 0.2, y, front + 0.012, metal).rotation.x = Math.PI / 2
  }

  const radius = Math.min(w * (index === 1 ? 0.39 : 0.32), body * 0.3)
  const centre = bottom + (body - panel) * 0.5
  const door = block(1, 1, 1, 0, centre, front + 0.004, glass, new THREE.CircleGeometry(radius * 0.8, 48))
  const rim = index === 0 ? metal : index === 1 ? black : index === 2 ? dark : white

  block(1, 1, 1, door.position.x, centre, front + 0.006, rim, new THREE.TorusGeometry(radius * 0.88, radius * (index === 1 ? 0.2 : 0.13), 12, 48))
  block(0.025, radius * 0.5, 0.022, radius * 0.9, centre, front + 0.028, index === 0 ? white : metal)
}

/** A washing machine, a tumble dryer, or the two stacked. */
function washer(block: Block, item: Product, size: Size, index: number, looks: Looks) {
  if (/stacked/i.test(item.label)) {
    const base = index === 3 ? size.h * 0.13 : 0
    const half = { ...size, h: (size.h - base) / 2 }
    const face = index === 3 ? 0 : index

    if (base > 0) {
      pedestal(block, size, base, 0, looks)
    }

    laundryFront(block, half, face, false, base, looks)
    laundryFront(block, half, face, true, base + half.h, looks)
  } else {
    laundryFront(block, size, index, /dryer/i.test(item.label), 0, looks)
  }
}

/** A bathroom stool; the step stool gets two treads. */
function stool(block: Block, item: Product, { w, h, d }: Size, index: number, looks: Looks) {
  const { paint, metal } = looks
  const round = item.shape === ITEM_SHAPE.Cylinder
  const step = /step stool/i.test(item.label)
  const thick = Math.min(0.045, h * 0.12)

  /** Adds a seat or shelf of the stool's outline. */
  const top = (bw: number, bh: number, bd: number, y: number, z = 0) => {
    if (round) {
      return disk(block, bw, bh, bd, 0, y, z, paint)
    }

    return rounded(block, bw, bh, bd, 0, y, z, 0.012, paint)
  }

  if (step) {
    top(w, thick, d * 0.56, h - thick / 2, -d * 0.22)
    top(w * 0.94, thick, d * 0.46, h * 0.5 - thick / 2, d * 0.27)

    for (const side of [-1, 1]) {
      const x = side * w * 0.43
      const look = index === 2 ? metal : paint

      if (index === 1) {
        block(thick, h - thick, d * 0.52, x, (h - thick) / 2, -d * 0.22, paint)
        block(thick, h * 0.5 - thick, d * 0.42, x, (h * 0.5 - thick) / 2, d * 0.26, paint)
      } else {
        rod(block, [x, 0, -d * 0.45], [x, h - thick, -d * 0.4], 0.016, look)
        rod(block, [x, 0, d * 0.45], [x, h - thick, -d * 0.04], 0.016, look)
      }
      if (index === 3) {
        rod(block, [x, h * 0.2, -d * 0.43], [x, h * 0.2, d * 0.35], 0.012, paint)
      }
    }
    if (index === 0) {
      for (let slot = -1; slot <= 1; slot++) {
        block(w * 0.9, 0.003, 0.012, 0, h, -d * 0.22 + slot * d * 0.13, looks.dark)
      }
    } else if (index === 4) {
      rounded(block, w * 0.34, 0.006, d * 0.12, 0, h, -d * 0.22, 0.003, looks.black)
    }

    return
  }

  if (index === 1) {
    if (round) {
      disk(block, w * 0.8, h * 0.84, d * 0.8, 0, h * 0.42, 0, paint, 0.78)
      disk(block, w, h * 0.16, d, 0, h * 0.92, 0, paint)
    } else {
      rounded(block, w * 0.9, h, d * 0.9, 0, h / 2, 0, 0.035, paint)
    }

    return
  }

  if (index === 4) {
    for (const side of [-1, 1]) {
      const wing = rounded(block, w * 0.54, thick, d * 0.82, side * w * 0.24, h - thick, 0, 0.02, paint)

      wing.rotation.z = side * 0.17
      rounded(block, thick, h - thick * 1.5, d * 0.7, side * w * 0.36, (h - thick * 1.5) / 2, 0, 0.012, paint)
    }
    rod(block, [-w * 0.36, h * 0.35, 0], [w * 0.36, h * 0.35, 0], 0.016, paint)

    return
  }

  if (index === 0) {
    const slats = 5

    for (let slat = 0; slat < slats; slat++) {
      const z = -d * 0.4 + (d * 0.8 * slat) / (slats - 1)
      const span = round ? w * Math.sqrt(Math.max(0.1, 1 - (z / (d / 2)) ** 2)) : w

      block(span, thick, d * 0.13, 0, h - thick / 2, z, paint)
    }
  } else {
    top(w, thick, d, h - thick / 2)
  }

  const wire = index === 2

  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      if (wire) {
        rod(block, [x * w * 0.24, h - thick, z * d * 0.24], [x * w * 0.4, 0, z * d * 0.32], 0.007, looks.black)
        rod(block, [x * w * 0.24, h - thick, z * d * 0.24], [x * w * 0.3, 0, z * d * 0.4], 0.007, looks.black)
      } else {
        rod(block, [x * w * 0.3, h - thick, z * d * 0.3], [x * w * 0.34, 0, z * d * 0.34], 0.018, paint)
      }
    }
  }

  if (index === 3) {
    top(w * 0.84, thick * 0.6, d * 0.84, h * 0.34)
    rounded(block, w * 0.48, h * 0.14, d * 0.48, 0, h * 0.34 + h * 0.09, 0, 0.025,
      new THREE.MeshStandardMaterial({ color: BUILDER.scene.linen, roughness: 0.96 }))
  }
}

/** Models the bathroom products standing on the floor in their chosen construction. */
export function bathroomFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material, fittings?: RoomFittings) {
  const design = catalogDesign(item.label, item.style)

  if (!design) {
    return false
  }

  const { index } = design
  const looks = looksFor(item.color, paint)

  switch (design.family) {
    case "bathTub":
      tub(block, size, index, looks)
      break
    case "bathTray":
      tray(block, size, index, looks)
      break
    case "bathGlass":
      glassShower(block, item, size, index, looks)
      break
    case "bathToilet":
      toilet(block, item, size, index, looks)
      break
    case "bathVanity":
      vanity(block, item, size, index, looks, fittings)
      break
    case "bathTowelRail":
      towelRail(block, size, index, looks)
      break
    case "bathWasher":
      washer(block, item, size, index, looks)
      break
    case "bathStool":
      stool(block, item, size, index, looks)
      break
    default:
      return false
  }

  return true
}

/** Models the bathroom wall pieces in their chosen construction. */
export function bathroomWallPreset(block: Block, item: Product, size: Size & { bottom: number }, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (design?.family === "bathMirror") {
    mirrorCabinet(block, item, size, design.index, looksFor(item.color, paint))
  } else if (design?.family === "bathLadder") {
    ladder(block, size, design.index, looksFor(item.color, paint))
  } else {
    return false
  }

  return true
}

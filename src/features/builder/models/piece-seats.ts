import * as THREE from "three"

import { OBJECT_STYLE, BUILDER, ITEM_FORM } from "@/lib/constants"
import { dressUpholstery, pillowShape } from "./upholstery"
import { surface } from "../scene/look-3d"
import { bedroomBedFrame } from "./bedroom-models"
import { material } from "./blocks-3d"
import { type PieceKit } from "./piece-kit"

/* The models of the things people sit and lie on: sofas, beds and chairs (see `piece` in scene-3d.ts). */

/**
 * A sofa: its base and legs, seat and back cushions and arms in the style chosen, or a chaise (a piece of an L).
 * @param kit - The piece's kit.
 */
export function sofaPiece(kit: PieceKit) {
  const { item, options, group, w, d, h, paint, style, darker, block, round, padded, taperedLegs } = kit

  // A plinth on short tapered legs, seat cushions side by side (one per seat), back cushions leaning on a low back
  // frame, and rounded arms, so it reads as an upholstered sofa or armchair.
  const swivel = /swivel reading chair/i.test(item.label)
  const foot = swivel ? Math.min(h * 0.19, 0.16) : Math.min(h * 0.16, 0.08 / (style?.profile ?? 1))
  const seat = Math.min(0.45, h * 0.55)
  const cushion = 0.13
  const arm = Math.min(0.16 * (style?.profile ?? 1) * (item.style === OBJECT_STYLE.PillowBack ? 1.45 : item.style === OBJECT_STYLE.BenchSeat ? 0.65 : 1), w * 0.18)
  const back = Math.min(0.24, d * 0.28)
  const frame = Math.min(0.1, back * 0.45)
  const armHeight = Math.min(h * 0.78, seat + 0.2)
  const arms = options.openRight ? 1 : 2
  const plinth = seat - cushion - foot
  const rolled = item.style === OBJECT_STYLE.Traditional || item.style === OBJECT_STYLE.Glam || item.style === OBJECT_STYLE.RolledTufted
  const sideArm = (x: number) => {
    padded(arm, armHeight - foot, d, x, foot + (armHeight - foot) / 2, 0, 0.06)

    if (item.style === OBJECT_STYLE.TrackArms) {
      padded(arm, h * 0.075, d * 0.96, x, armHeight, 0, h * 0.015)
    }

    if (rolled || item.style === OBJECT_STYLE.ChannelBack) {
      const roll = block(1, 1, 1, x, armHeight, 0, paint, new THREE.CylinderGeometry(1, 1, 1, 32))

      roll.rotation.x = Math.PI / 2
      roll.scale.set(arm * 0.62, d * 0.98, arm * 0.62)
    }
  }
  const gap = 0.012

  if (swivel) {
    round(w * 0.80, foot * 0.25, d * 0.80, foot / 8, 0.5, 0.5, darker)
    round(w * 0.27, foot * 0.82, d * 0.27, foot * 0.61, 0.5, 0.5, darker)
  } else {
    taperedLegs(foot, 0.045, 0.04, darker)
  }
  padded(w, plinth, d, 0, foot + plinth / 2, 0, 0.02)

  if (style) {
    const rail = Math.min(0.055, plinth * 0.25)

    padded(w * 0.98, rail, d * 0.99, 0, foot + rail / 2, 0, rail / 4, darker)
  }

  if (options.chaise) {
    // The leg of a corner sofa: one long seat cushion with an arm on its outer side, its back being the run's seat.
    const chaise = sewnCushion(w - arm - gap, cushion, d - gap, paint)

    chaise.position.set(-arm / 2, seat - cushion / 2, 0)
    group.add(chaise)
    sideArm(w / 2 - arm / 2)

    return
  }

  const inner = w - arms * arm
  const seats = item.style === OBJECT_STYLE.Modern || item.style === OBJECT_STYLE.BenchSeat ? 1 : Math.max(1, Math.min(3, Math.round(inner / 0.7)))
  const each = inner / seats
  const left = -w / 2 + arm
  const backHeight = h - seat

  padded(w, h - foot - plinth - 0.06, frame, 0, foot + plinth + (h - foot - plinth - 0.06) / 2, -d / 2 + frame / 2, 0.03)

  for (let n = 0; n < seats; n++) {
    const x = left + each * (n + 0.5)

    const pad = sewnCushion(each - gap, cushion, d - back + 0.04 - gap, paint)
    const loose = item.style === OBJECT_STYLE.PillowBack
    const pillow = sewnCushion(each - gap, backHeight * (loose ? 0.83 : 0.96), (back - frame) * (loose ? 1.5 : 1), paint, true)

    pad.position.set(x, seat - cushion / 2, (back - 0.04) / 2)
    pillow.position.set(x, seat + backHeight * 0.46 - 0.02, -d / 2 + frame + (back - frame) / 2)
    pillow.rotation.x = loose ? -0.25 : -0.12
    pillow.rotation.z = loose ? (n % 2 ? 0.10 : -0.10) : 0

    if (item.style === OBJECT_STYLE.ChannelBack) {
      const channel = each / 5

      for (let column = 0; column < 5; column++) {
        padded(channel * 0.91, backHeight * 0.88, back * 0.35, x + (column - 2) * channel,
          seat + backHeight * 0.46, -d / 2 + back * 0.94, channel * 0.40)
      }
    }

    if (rolled || item.style === OBJECT_STYLE.MidCentury) {
      for (const fraction of [-0.23, 0.23]) {
        const button = new THREE.Mesh(new THREE.SphereGeometry(Math.min(item.style === OBJECT_STYLE.RolledTufted ? 0.017 : 0.012, each * 0.04), 10, 8), darker)

        button.scale.z = 0.45
        button.position.set(each * fraction, 0, (back - frame) * 0.49)
        pillow.add(button)
      }
    }

    group.add(pad, pillow)
  }

  sideArm(-w / 2 + arm / 2)
  dressUpholstery(kit, seat, arm)

  if (!options.openRight) {
    sideArm(w / 2 - arm / 2)
  }
}

/**
 * A bed: its frame and headboard (the bedroom's own designs when it has one), mattress and bedding.
 * @param kit - The piece's kit.
 */
export function bedPiece(kit: PieceKit) {
  const { item, w, d, h, paint, darker, block, padded, taperedLegs, dimensions } = kit

  // A frame on low legs, a pale mattress, the bedding in the bed's color over two thirds of it with its top folded
  // back, soft pillows against an upholstered headboard.
  const foot = Math.min(0.07, h * 0.14)
  const frame = Math.min(0.3, h * 0.35)
  const mattress = Math.min(0.22, h * 0.25)
  const head = Math.min(0.09, d * 0.05)
  const sheet = surface(BUILDER.scene.linen, "cotton", null)
  const pillows = w > 1.2 ? 2 : 1
  const gap = Math.min(0.04, w * 0.18, d * 0.18)
  const length = d - head - gap
  const duvet = length * 0.68
  const top = frame + mattress
  const lying = d / 2 - duvet / 2
  const fold = Math.min(0.22, duvet * 0.42)
  const pillowDepth = Math.min(0.42, d * 0.24)
  const pillowHeight = Math.min(0.14, h * 0.20)

  if (!bedroomBedFrame(block, item, dimensions, { frame, foot, head }, paint, darker)) {
    taperedLegs(foot, 0.05, 0.03, darker)
    padded(w, frame - foot, d - head, 0, foot + (frame - foot) / 2, head / 2, 0.02, darker)
    padded(w, h - foot, head, 0, foot + (h - foot) / 2, -d / 2 + head / 2, 0.04, darker)
  }
  padded(w - gap, mattress, length, 0, frame + mattress / 2, head / 2, 0.06, sheet)
  // The bedding hangs over the mattress's sides and foot, down to the frame.
  const cover = surface(item.color, "linen", item.sheen)
  const quilt = padded(w - 0.01, mattress + 0.05, duvet, 0, frame + (mattress + 0.05) / 2, lying, 0.06, cover)
  const fabric = quilt.geometry.getAttribute("position")

  // Ease the quilt around the mattress, with small gathers along the hanging sides.
  for (let i = 0; i < fabric.count; i++) {
    const x = fabric.getX(i)
    const z = fabric.getZ(i)

    fabric.setX(i, x * (1 + 0.012 * Math.sin(z * 21) * Math.cos(z * 9)))
  }

  quilt.geometry.computeVertexNormals()
  padded(w - 0.01, Math.min(0.06, mattress * 0.55), fold, 0, top + Math.min(0.04, mattress * 0.30), lying - duvet / 2 + fold / 2, 0.03, cover)
  dressUpholstery(kit, top + 0.05, gap, true)

  for (let i = 0; i < pillows; i++) {
    const span = (w - 2 * gap) / pillows
    const x = -w / 2 + gap + span * (i + 0.5)
    const plump = block(1, 1, 1, x, top + pillowHeight / 2,
      -d / 2 + head + pillowDepth * 0.61, sheet, pillowShape(span - gap, pillowHeight, pillowDepth))

    plump.rotation.x = 0.18
  }
}

/**
 * A chair or stool: its seat, back and legs, of the kind its label names (office, dining, lounge, windsor...).
 * @param kit - The piece's kit.
 */
export function chairPiece(kit: PieceKit) {
  const { item, group, w, d, h, paint, block, round, padded, taperedLegs } = kit

  if (item.form === ITEM_FORM.Swivel) {
    // An office chair: five spokes on wheels, a gas column, a padded seat, a tall back leaning slightly back, and
    // two armrests on posts, so the photo shows an office chair rather than a dining chair.
    const seat = Math.min(0.5, h * 0.42)
    const metal = new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, roughness: 0.35, metalness: 0.8 })
    const frame = material(BUILDER.scene.chairFrame, 0.45)
    const reach = Math.min(w, d) / 2
    const pad = Math.min(0.08, (h - seat) * 0.2)
    const backHeight = h - seat - pad

    for (let i = 0; i < 5; i++) {
      const turn = (i * 2 * Math.PI) / 5
      const spoke = block(reach, 0.03, 0.04, (Math.sin(turn) * reach) / 2, 0.07, (Math.cos(turn) * reach) / 2, frame)
      const wheel = block(1, 1, 1, Math.sin(turn) * reach * 0.95, 0.03, Math.cos(turn) * reach * 0.95, frame, new THREE.SphereGeometry(0.5, 12, 8))

      spoke.rotation.y = turn - Math.PI / 2
      wheel.scale.set(0.05, 0.05, 0.05)
    }

    const column = block(1, 1, 1, 0, (0.08 + seat - pad) / 2, 0, metal, new THREE.CylinderGeometry(0.5, 0.5, 1, 16))

    column.scale.set(0.05, seat - pad - 0.08, 0.05)
    padded(w * 0.9, pad, d * 0.85, 0, seat - pad / 2, d * 0.05, 0.035)
    const back = padded(w * 0.85, backHeight, 0.08, 0, seat + backHeight / 2, -d / 2 + 0.06, 0.04)

    back.rotation.x = -0.1
    block(w * 0.3, 0.04, 0.1, 0, seat - pad - 0.02, -d / 2 + 0.1, frame)

    for (const side of [-1, 1]) {
      block(0.03, 0.2, 0.03, side * (w / 2 - 0.04), seat + 0.1, 0, frame)
      padded(0.07, 0.035, d * 0.45, side * (w / 2 - 0.04), seat + 0.21, 0, 0.015, frame)
    }

    return
  }

  // A dining chair on four tapering legs, its back leaning back a little. Upholstered (its material a fabric or
  // leather) it has a padded seat and a padded back on dark legs; otherwise a wooden seat with eased edges and a
  // curved back rest on two posts rising from the back legs, so it reads as a chair from any side. A stool with a
  // back (a bar or counter stool) has its seat at counter height, a short back above it and a footrest between its
  // legs: at a dining chair's seat height its tall back read as a lounge seat.
  const C = BUILDER.scene.chair
  const stool = item.label.toLowerCase().includes(BUILDER.stoolWord)
  const seat = stool ? h * C.stoolSeat : Math.min(C.seat, h * 0.53)
  const rise = h - seat

  if (stool) {
    block(w * 0.8, C.leg * 0.6, C.leg * 0.6, 0, seat * C.footrest, d / 2 - C.inset - C.leg, material(C.legs, 0.5))
  }

  // A Windsor seat is wooden however it is named; a metal frame has slim black legs, wooden legs their wood's color.
  const windsor = BUILDER.windsorWords.test(item.label)
  const metalFrame = BUILDER.metalFrameWords.test(`${item.material ?? ""} ${item.label}`)

  if (BUILDER.curvedBackWords.test(item.label)) {
    // A curved back: a padded (or woven) shell wrapping round the back and sides of the seat, on its legs.
    const legLook = material(metalFrame ? C.metal : BUILDER.woodLegWords.test(item.label) ? C.woodLegs : C.legs, metalFrame ? 0.35 : 0.5)
    const radius = Math.min(w, d) / 2 - C.inset
    const height = rise * C.backShare
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.92, height, 32, 1, true, Math.PI - C.wrap / 2, C.wrap), paint.clone())

    ;(shell.material as THREE.Material).side = THREE.DoubleSide
    taperedLegs(seat - C.cushion, metalFrame ? C.metalLeg : C.leg, C.inset, legLook)
    round(w * 0.94, C.cushion, d * 0.94, seat - C.cushion / 2)
    shell.position.set(0, seat + height / 2 - C.cushion / 2, 0)
    group.add(shell)

    return
  }

  if (!windsor && BUILDER.upholsteredWords.test(`${item.material ?? ""} ${item.label}`)) {
    const legLook = material(metalFrame ? C.metal : BUILDER.woodLegWords.test(item.label) ? C.woodLegs : C.legs, metalFrame ? 0.35 : 0.5)

    taperedLegs(seat - C.cushion, metalFrame ? C.metalLeg : C.leg, C.inset, legLook)
    padded(w, C.cushion, d * 0.96, 0, seat - C.cushion / 2, d * 0.02, C.round)
    padded(w * 0.96, rise, C.backDepth, 0, seat + rise / 2, -d / 2 + C.backDepth / 2, C.round).rotation.x = -C.lean

    return
  }

  const post = Math.min(C.leg, w / 8, d / 8)
  const back = -(d / 2 - C.inset - post / 2)

  taperedLegs(seat - C.board, post, C.inset)
  padded(w, C.board, d, 0, seat - C.board / 2, 0, C.board / 3)

  for (const side of [-1, 1]) {
    block(post, rise, post, side * (w / 2 - C.inset - post / 2), seat + rise / 2, back).rotation.x = -C.lean / 2
  }

  // The back rest: a strip of a circle round the sitter, its middle on the back posts and its ends on them too.
  const radius = (w / 2 - C.inset) / Math.sin(C.curve / 2)
  const bothSides = paint.clone()

  bothSides.side = THREE.DoubleSide
  block(1, 1, 1, 0, h - rise * C.rest / 2, back + radius, bothSides, new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, Math.PI - C.curve / 2, C.curve)).scale.set(radius, rise * C.rest, radius)

  // A Windsor back: thin spindles from the seat up to the curved rail, along its curve.
  for (let s = 0; windsor && s < C.spindles; s++) {
    const turn = Math.PI - C.curve / 2 + (C.curve * (s + 0.5)) / C.spindles
    const length = rise * (1 - C.rest)
    const spindle = block(1, 1, 1, radius * Math.sin(turn), seat + length / 2, back + radius + radius * Math.cos(turn), paint, new THREE.CylinderGeometry(0.5, 0.5, 1, 8))

    spindle.scale.set(0.012, length, 0.012)
  }
}

/**
 * A sewn cushion with a crowned face and a piped perimeter. Rounding a unit sphere with signed powers
 * preserves its broad upholstered faces and gives a continuous curve from the crown down to the seam.
 */
function sewnCushion(width: number, height: number, depth: number, paint: THREE.Material, upright = false) {
  const shape = new THREE.SphereGeometry(1, 48, 28)
  const positions = shape.getAttribute("position")
  const group = new THREE.Group()
  const half = [width, height, depth].map((side) => Math.max(0.001, side / 2))
  const soften = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.42)
  const seam: THREE.Vector3[] = []

  for (let i = 0; i < positions.count; i++) {
    const x = soften(positions.getX(i))
    const y = soften(positions.getY(i))
    const z = soften(positions.getZ(i))
    const compression = 0.085 * (1 - x * x) ** 2

    positions.setXYZ(i, half[0] * x, half[1] * (upright ? y : y - compression * Math.max(0, y) ** 4),
      half[2] * (upright ? z - compression * Math.max(0, z) ** 4 : z))
  }

  shape.computeVertexNormals()
  const body = new THREE.Mesh(shape, paint)

  body.castShadow = body.receiveShadow = true
  group.add(body)

  for (let i = 0; i < 80; i++) {
    const turn = 2 * Math.PI * i / 80
    const a = soften(Math.cos(turn))
    const b = soften(Math.sin(turn))

    seam.push(upright ? new THREE.Vector3(a * half[0], b * half[1], 0) : new THREE.Vector3(a * half[0], 0, b * half[2]))
  }

  const cord = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam, true), 96, Math.min(0.0035, ...half.map((side) => side * 0.04)), 6, true)

  group.add(new THREE.Mesh(cord, paint))

  return group
}

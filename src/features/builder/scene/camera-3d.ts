import * as THREE from "three"
import { VIEW_CORNER, BUILDER } from "@/lib/constants"
import { type Plan } from "../types"
import { type Vec3 } from "./panorama"
import { cameraStand } from "../room/room-outline"
import { type Frame } from "../hooks/use-view-zoom"
import { cornerProjection, middleProjection } from "./room-camera"

/**
 * A camera looking one way, square for one face of a cube camera.
 * @param at - Where it stands.
 * @param forward - Where it looks.
 * @param up - Which way is up in its picture.
 * @param fov - Its lens across its height, in degrees: 90 for a cube face.
 * @param aspect - Its picture's width over its height.
 */
export function cubeCamera(at: THREE.Vector3, forward: Vec3, up: Vec3, fov = 90, aspect = 1) {
  const face = new THREE.PerspectiveCamera(fov, aspect, 0.05, 100)

  face.position.copy(at)
  face.up.set(...up)
  face.lookAt(at.x + forward[0], at.y + forward[1], at.z + forward[2])

  return face
}

/**
 * A photographer's eye height in the room, in metres: below its ceiling.
 * @param plan - The room.
 */
export function eyeHeight(plan: Pick<Plan, "height">) {
  return Math.min(BUILDER.scene.eyeHeight, plan.height - 0.3)
}

/** The whole picture, as shares of it. */
export const WHOLE_PICTURE: Frame = { x: 0, y: 0, width: 1, height: 1 }

/**
 * The camera: across the room from the middle of the wall in view, just inside the room (`cameraStand`), at a
 * photographer's height, held level and looking straight at the wall in view. Its lens shows the room's whole width from halfway to the far wall
 * (within an interior photographer's widest range), so the side walls and what stands by them are in the picture, and
 * it is shifted down to show more floor than ceiling. The level middle view backs up through an outer wall opening
 * with a narrower lens to reduce foreground magnification. From a near corner it is turned to look diagonally across the
 * room with a narrower lens through the rear opening where it fits. From the plan's camera spot it looks towards the wall's middle, its lens fitted
 * from where it stands. The API's PlanCamera uses the same lens.
 * @param plan - The room.
 * @param width - The picture's width.
 * @param height - The picture's height.
 * @param crop - The part of the picture shown, as shares of it (zoomed in); the whole picture when missing.
 * @param level - Whether this is the level view, which can use the opening behind the camera.
 */
export function camera(plan: Plan, width: number, height: number, crop: Frame = WHOLE_PICTURE, level = true) {
  const eye = eyeHeight(plan)
  const stand = cameraStand(plan)
  const [across, away] = [stand.across / 100, stand.stand / 100]
  const [x, z] = [stand.x / 100, stand.y / 100]

  // The horizontal view that fits the far wall, kept in a wide lens's range, then the vertical view of the taller,
  // shifted frame the picture is cut from.
  // The whole width shows from part of the way to the far wall, so the side walls are in the picture.
  const fit = THREE.MathUtils.radToDeg(2 * Math.atan((across / 2) / Math.max(BUILDER.scene.minFitDistance / 100, away * BUILDER.scene.fitDepthShare)))
  const fov = stand.fov ?? Math.min(BUILDER.scene.maxFov, Math.max(BUILDER.scene.minFov, fit))
  const slope = Math.tan(THREE.MathUtils.degToRad(fov) / 2)
  const fullHeight = height * (1 + BUILDER.scene.lensShift)
  const framing = {
    stand: away, slope, aspect: width / height,
    opening: { distance: stand.deep / 100, halfWidth: level ? stand.openingHalfWidth / 100 : 0, below: eye, above: plan.height - eye },
  }
  const corner = stand.corner === VIEW_CORNER.Left || stand.corner === VIEW_CORNER.Right
  const projection = corner ? cornerProjection(framing, stand.turn) : { ...middleProjection(framing), turn: stand.turn }
  const pullback = projection.stand - away
  const [normalX, normalZ] = [stand.normalX, stand.normalY]
  const [eyeX, eyeZ] = [x + normalX * pullback, z + normalZ * pullback]
  const [cos, sin] = [Math.cos(projection.turn), Math.sin(projection.turn)]
  const vertical = 2 * Math.atan(projection.slope * (fullHeight / width))
  const view = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(vertical), width / fullHeight, 0.05, 100)

  // The picture is the bottom of the taller frame (the lens shifted down), and a zoom shows part of the picture.
  view.setViewOffset(width, fullHeight, crop.x * width, fullHeight - height + crop.y * height, crop.width * width, crop.height * height)
  view.position.set(eyeX, eye, eyeZ)
  view.lookAt(eyeX - normalX * cos + normalZ * sin, eye, eyeZ - normalZ * cos - normalX * sin)

  return view
}

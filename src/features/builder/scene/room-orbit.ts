import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"

import { BUILDER } from "@/lib/constants"
import type { Plan } from "../types"
import { OrbitFocus } from "./orbit-focus"
import { PlanScene, placedBounds, type PlacedRoom } from "./scene-3d"

const O = BUILDER.orbit

/** An orbit angle and zoom relative to the fit for the current viewport, and how far the view is moved sideways (metres). */
export type OrbitPose = { azimuth: number; polar: number; zoom: number; panX?: number; panZ?: number }

/** What Orbit shows: one room, or a floor's rooms where they stand. */
export type OrbitSubject = Plan | PlacedRoom[]

/** Controls a cutaway camera while the interactive room renderer retains the scene. */
export class RoomOrbit {
  private readonly canvas: HTMLCanvasElement
  private readonly onPose: (pose: OrbitPose) => void
  private pose: OrbitPose | null
  private readonly camera = new THREE.PerspectiveCamera(O.fov)
  private readonly renderer: PlanScene
  private readonly controls: OrbitControls
  private readonly observer: ResizeObserver
  private subject: OrbitSubject | null = null
  private frame = 0
  private fitDistance = 1
  private bounds = new THREE.Box3()
  private marked: string | null = null
  /** Whether the view stands inside the room, at eye height, instead of orbiting it. */
  private inside = false
  /** Which corner of the room the view stands in (0 to 3) when walking inside. */
  private corner = 0
  private readonly marker: OrbitFocus | null

  /**
   * @param canvas - The Orbit canvas.
   * @param pose - The previous pose when returning from Photo view.
   * @param onPose - Saves the latest Orbit pose in the viewer only.
   * @param overlay - A canvas laid over this one, where the chosen room is drawn sharp while the rest is blurred.
   */
  constructor(canvas: HTMLCanvasElement, pose: OrbitPose | null, onPose: (pose: OrbitPose) => void, overlay?: HTMLCanvasElement | null) {
    this.canvas = canvas
    this.pose = pose
    this.onPose = onPose
    this.renderer = new PlanScene(canvas, true)
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.screenSpacePanning = false
    this.marker = overlay ? new OrbitFocus(canvas, overlay, () => this.silhouette()) : null
    this.controls.minPolarAngle = O.minPolar
    this.controls.maxPolarAngle = O.maxPolar
    this.controls.touches.TWO = THREE.TOUCH.DOLLY_PAN
    this.controls.addEventListener("change", this.changed)
    this.observer = new ResizeObserver(() => this.fit(this.pose))
    this.observer.observe(canvas)
  }

  /**
   * Draws the latest room (or floor) and refits the current orbit to any changes in its size.
   * @param subject - The current room, or a floor's rooms.
   */
  show(subject: OrbitSubject) {
    this.subject = subject
    this.fit(this.pose)
  }

  /**
   * Steps the orbit around or above the room.
   * @param direction - The direction to rotate.
   */
  turn(direction: "left" | "right" | "up" | "down") {
    if (direction === "left" || direction === "right") {
      // Orbiting turns the room; standing inside turns the head, the other way round.
      this.controls.rotateLeft((direction === "left") !== this.inside ? O.turn : -O.turn)
    } else {
      // Orbiting, "up" raises the camera; standing inside, it lifts the gaze, which is the camera sinking below its target.
      this.controls.rotateUp((direction === "up") !== this.inside ? O.turn : -O.turn)
    }
  }

  /**
   * Moves the view sideways, along the ground, as far as the room's (or floor's) edge.
   * @param direction - Which way the view moves.
   */
  pan(direction: "left" | "right") {
    const across = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0).setY(0).normalize()
    const step = across.multiplyScalar((direction === "left" ? -1 : 1) * this.reach())

    this.camera.position.add(step)
    this.controls.target.add(step)
    this.controls.update()
  }

  /** How far one step moves the view: a stride inside the room, a share of the distance when orbiting. */
  private reach() {
    return this.inside ? O.stride : this.controls.getDistance() * O.panStep
  }

  /** Whether the view stands inside the room. */
  get walking() {
    return this.inside
  }

  /**
   * Puts the view inside the room, at eye height, in one of its four corners looking across it, so most of the room is
   * in sight; the arrow keys then walk, turn and tilt the head. Called again while inside, it moves to the next corner.
   */
  enter() {
    if (!this.subject) {
      return
    }

    if (this.inside) {
      this.corner = (this.corner + 1) % 4
    }

    const spot = this.spot()
    const eye = new THREE.Vector3(0, spot ? spot.eyeY : Math.min(O.eyeHeight, this.bounds.max.y * 0.9), 0)
    const azimuth = this.controls.getAzimuthalAngle()
    const ahead = spot ? spot.toward : new THREE.Vector3(-Math.sin(azimuth), 0, -Math.cos(azimuth))

    eye.x = spot ? spot.at.x : this.controls.target.x
    eye.z = spot ? spot.at.z : this.controls.target.z
    this.inside = true
    this.camera.userData.inside = true
    this.marker?.stop()
    this.controls.minDistance = O.lookDistance
    this.controls.maxDistance = O.lookDistance
    this.controls.minPolarAngle = O.insideMinPolar
    this.controls.maxPolarAngle = O.insideMaxPolar
    this.controls.enableZoom = false
    this.controls.target.copy(eye).addScaledVector(ahead, O.lookDistance)
    this.camera.position.copy(eye)
    this.camera.near = 0.05
    this.camera.updateProjectionMatrix()
    this.controls.update()
    this.changed()
  }

  /** Moves the view to the current corner of the marked room, looking across it, at the same height. */
  private standIn() {
    const spot = this.spot()

    if (!spot) {
      return
    }

    // The gaze keeps its tilt, but the head goes to the eye height of the new room (which may be on another floor).
    const tilt = this.controls.target.y - this.camera.position.y

    this.camera.position.set(spot.at.x, spot.eyeY, spot.at.z)
    this.controls.target.set(spot.at.x + spot.toward.x * O.lookDistance, spot.eyeY + tilt, spot.at.z + spot.toward.z * O.lookDistance)
    this.controls.update()
    this.changed()
  }

  /**
   * Where to stand in the marked room (or the single room): near the current corner, the eye height there (above the
   * room's floor, which is higher on an upper storey), and the ground direction towards the room's middle; null when
   * there is no such room.
   */
  private spot() {
    const subject = this.subject
    const room = Array.isArray(subject) ? subject.find((placed) => placed.plan.id === this.marked) : subject ? { plan: subject, x: 0, z: 0, turn: 0 } : undefined

    if (!room) {
      return null
    }

    const xs = room.plan.outline.map((point) => point.x / 100)
    const zs = room.plan.outline.map((point) => point.y / 100)
    const middle = new THREE.Vector2((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2)
    // The bounding box's corners, back-left, back-right, front-right, front-left.
    const corner = new THREE.Vector2(this.corner === 0 || this.corner === 3 ? Math.min(...xs) : Math.max(...xs), this.corner < 2 ? Math.min(...zs) : Math.max(...zs))
    const vertex = room.plan.outline
      .map((point) => new THREE.Vector2(point.x / 100, point.y / 100))
      .reduce((best, point) => (point.distanceTo(corner) < best.distanceTo(corner) ? point : best))
    const across = middle.clone().sub(vertex)
    const at = vertex.clone().add(across.clone().normalize().multiplyScalar(Math.min(O.cornerInset, across.length() / 2)))
    const up = new THREE.Vector3(0, 1, 0)
    const angle = THREE.MathUtils.degToRad(-room.turn)
    const place = (point: THREE.Vector2) => new THREE.Vector3(point.x, 0, point.y).applyAxisAngle(up, angle).add(new THREE.Vector3(room.x, 0, room.z))
    const from = place(at)

    return { at: from, toward: place(middle).sub(from).setY(0).normalize(), eyeY: (room.base ?? 0) + Math.min(O.eyeHeight, room.plan.height * 0.9) }
  }

  /**
   * Moves the view forward (into the room) or back, along the ground, in the direction the camera faces.
   * @param forward - Whether to move forward; false moves back.
   */
  walk(forward: boolean) {
    const ahead = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 2).setY(0).normalize().negate()
    const step = ahead.multiplyScalar((forward ? 1 : -1) * this.reach())

    this.camera.position.add(step)
    this.controls.target.add(step)
    this.controls.update()
  }

  /**
   * Puts a room of the floor in focus: everything else is blurred. Walking inside leaves the whole view sharp.
   * @param planId - The room's plan; null brings the whole floor back into focus.
   */
  mark(planId: string | null) {
    this.marked = planId

    if (planId && this.inside) {
      this.standIn()
    } else if (this.subject) {
      // Drawn again, so the sharp room is copied from a fresh picture.
      this.changed()
    }
  }

  /**
   * Zooms toward or away from the plan.
   * @param inward - Whether to zoom in.
   */
  zoom(inward: boolean) {
    if (inward) {
      this.controls.dollyIn(1 / O.zoomStep)
    } else {
      this.controls.dollyOut(1 / O.zoomStep)
    }
  }

  /** Restores the initial overhead angle and framing for the current room. */
  reset() {
    this.leave()
    this.fit(null)
  }

  /** Steps back out of the room to the orbit's limits. */
  private leave() {
    if (!this.inside) {
      return
    }

    this.inside = false
    this.corner = 0
    this.camera.userData.inside = false
    this.controls.minPolarAngle = O.minPolar
    this.controls.maxPolarAngle = O.maxPolar
    this.controls.enableZoom = true
  }

  /** Disconnects the controls and releases the canvas's GPU resources. */
  dispose() {
    cancelAnimationFrame(this.frame)
    this.observer.disconnect()
    this.marker?.stop()
    this.controls.removeEventListener("change", this.changed)
    this.controls.dispose()
    this.renderer.dispose("detached")
  }

  /** Fits the room's (or floor's) bounding sphere into the narrower axis of the current canvas. */
  private fit(pose: OrbitPose | null) {
    const { clientWidth, clientHeight } = this.canvas
    const subject = this.subject

    if (!subject || (Array.isArray(subject) && subject.length === 0) || !clientWidth || !clientHeight) {
      return
    }

    const box = Array.isArray(subject) ? placedBounds(subject) : new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(subject.width, subject.height, subject.length))
    const middle = box.getCenter(new THREE.Vector3())
    const aspect = clientWidth / clientHeight
    const vertical = THREE.MathUtils.degToRad(O.fov) / 2
    const field = Math.min(vertical, Math.atan(Math.tan(vertical) * aspect))
    const radius = box.getSize(new THREE.Vector3()).length() / 2
    const { azimuth, polar, zoom, panX = 0, panZ = 0 } = pose ?? { azimuth: O.azimuth, polar: O.polar, zoom: 1 }

    this.bounds = box

    if (this.inside) {
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
      this.changed()

      return
    }

    this.fitDistance = (radius * O.margin) / Math.sin(field)
    this.controls.minDistance = this.fitDistance / O.maxZoom
    this.controls.maxDistance = this.fitDistance / O.minZoom
    this.controls.target.copy(middle).add(new THREE.Vector3(panX, 0, panZ))
    this.camera.aspect = aspect
    this.camera.near = radius / 100
    this.camera.far = this.controls.maxDistance + radius * 2
    this.camera.updateProjectionMatrix()
    this.camera.position.setFromSphericalCoords(this.fitDistance / zoom, polar, azimuth).add(this.controls.target)
    this.controls.update()
    this.changed()
  }

  /** Records the pose immediately and coalesces pointer or pinch events into one redraw per animation frame. */
  private changed = () => {
    this.keepInside()

    const middle = this.bounds.getCenter(new THREE.Vector3())

    // Inside the room the orbit's pose is left as it was, for coming back out to it.
    if (!this.inside) {
      this.pose = {
        azimuth: this.controls.getAzimuthalAngle(),
        polar: this.controls.getPolarAngle(),
        zoom: this.fitDistance / this.controls.getDistance(),
        panX: this.controls.target.x - middle.x,
        panZ: this.controls.target.z - middle.z,
      }
      this.onPose(this.pose)
    }

    if (!this.frame) {
      this.frame = requestAnimationFrame(() => {
        this.frame = 0

        const subject = this.subject

        if (Array.isArray(subject)) {
          this.renderer.renderFloorOrbit(subject, this.camera, this.canvas.clientWidth, this.canvas.clientHeight)
        } else if (subject) {
          this.renderer.renderOrbit(subject, this.camera, this.canvas.clientWidth, this.canvas.clientHeight)
        }

        this.marker?.refresh()
      })
    }
  }

  /** Pulls the view's centre back onto the room's (or floor's) footprint, moving the camera with it. */
  private keepInside() {
    const target = this.controls.target
    const inside = new THREE.Vector3(
      THREE.MathUtils.clamp(target.x, this.bounds.min.x, this.bounds.max.x),
      target.y,
      THREE.MathUtils.clamp(target.z, this.bounds.min.z, this.bounds.max.z)
    )
    const back = inside.clone().sub(target)

    if (back.lengthSq() > 0) {
      this.camera.position.add(back)
      target.copy(inside)
    }
  }

  /**
   * The marked room's silhouette on the canvas, in CSS pixels: the outline of its floor and ceiling, as the camera sees
   * them. Null when no room is marked, or when the view stands inside one.
   */
  private silhouette() {
    const room = Array.isArray(this.subject) ? this.subject.find((placed) => placed.plan.id === this.marked) : undefined

    if (!room || this.inside) {
      return null
    }

    const up = new THREE.Vector3(0, 1, 0)
    const angle = THREE.MathUtils.degToRad(-room.turn)
    const { clientWidth, clientHeight } = this.canvas
    const base = room.base ?? 0

    this.camera.updateMatrixWorld()

    const points = room.plan.outline.flatMap((corner) =>
      [base, base + room.plan.height].map((y) => {
        const point = new THREE.Vector3(corner.x / 100, y, corner.y / 100).applyAxisAngle(up, angle).add(new THREE.Vector3(room.x, 0, room.z)).project(this.camera)

        return { x: ((point.x + 1) / 2) * clientWidth, y: ((1 - point.y) / 2) * clientHeight }
      })
    )

    return convexHull(points)
  }
}

/**
 * The smallest convex shape around some points (Andrew's monotone chain).
 * @param points - The points.
 */
function convexHull(points: { x: number; y: number }[]) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const turn = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const half = (list: { x: number; y: number }[]) => {
    const chain: { x: number; y: number }[] = []

    for (const point of list) {
      while (chain.length >= 2 && turn(chain[chain.length - 2], chain[chain.length - 1], point) <= 0) {
        chain.pop()
      }

      chain.push(point)
    }

    chain.pop()

    return chain
  }

  return [...half(sorted), ...half([...sorted].reverse())]
}

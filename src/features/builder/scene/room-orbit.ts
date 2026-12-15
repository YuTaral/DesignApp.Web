import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"

import { BUILDER } from "@/lib/constants"
import type { Plan } from "../types"
import { OrbitMarker } from "./orbit-marker"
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
  private readonly marker: OrbitMarker | null

  /**
   * @param canvas - The Orbit canvas.
   * @param pose - The previous pose when returning from Photo view.
   * @param onPose - Saves the latest Orbit pose in the viewer only.
   * @param overlay - A canvas laid over this one, where a room is marked.
   */
  constructor(canvas: HTMLCanvasElement, pose: OrbitPose | null, onPose: (pose: OrbitPose) => void, overlay?: HTMLCanvasElement | null) {
    this.canvas = canvas
    this.pose = pose
    this.onPose = onPose
    this.renderer = new PlanScene(canvas, true)
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.screenSpacePanning = false
    this.marker = overlay ? new OrbitMarker(overlay, () => this.footprint()) : null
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
      this.controls.rotateLeft(direction === "left" ? O.turn : -O.turn)
    } else {
      this.controls.rotateUp(direction === "up" ? O.turn : -O.turn)
    }
  }

  /**
   * Moves the view sideways, along the ground, as far as the room's (or floor's) edge.
   * @param direction - Which way the view moves.
   */
  pan(direction: "left" | "right") {
    const across = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0).setY(0).normalize()
    const step = across.multiplyScalar((direction === "left" ? -1 : 1) * this.controls.getDistance() * O.panStep)

    this.camera.position.add(step)
    this.controls.target.add(step)
    this.controls.update()
  }

  /**
   * Marks a room of the floor for a moment, with its outline and fill pulsing on the floor.
   * @param planId - The room's plan; null clears the mark.
   */
  mark(planId: string | null) {
    this.marked = planId

    if (planId) {
      this.marker?.start()
    } else {
      this.marker?.stop()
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
    this.fit(null)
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

    this.pose = {
      azimuth: this.controls.getAzimuthalAngle(),
      polar: this.controls.getPolarAngle(),
      zoom: this.fitDistance / this.controls.getDistance(),
      panX: this.controls.target.x - middle.x,
      panZ: this.controls.target.z - middle.z,
    }
    this.onPose(this.pose)

    if (!this.frame) {
      this.frame = requestAnimationFrame(() => {
        this.frame = 0

        const subject = this.subject

        if (Array.isArray(subject)) {
          this.renderer.renderFloorOrbit(subject, this.camera, this.canvas.clientWidth, this.canvas.clientHeight)
        } else if (subject) {
          this.renderer.renderOrbit(subject, this.camera, this.canvas.clientWidth, this.canvas.clientHeight)
        }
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

  /** The marked room's corners on the canvas, in CSS pixels; null when there is no such room on the floor. */
  private footprint() {
    const room = Array.isArray(this.subject) ? this.subject.find((placed) => placed.plan.id === this.marked) : undefined

    if (!room) {
      return null
    }

    const up = new THREE.Vector3(0, 1, 0)
    const angle = THREE.MathUtils.degToRad(-room.turn)
    const { clientWidth, clientHeight } = this.canvas

    this.camera.updateMatrixWorld()

    return room.plan.outline.map((corner) => {
      // A touch above the floor, so the mark isn't cut by it.
      const point = new THREE.Vector3(corner.x / 100, 0.02, corner.y / 100).applyAxisAngle(up, angle).add(new THREE.Vector3(room.x, 0, room.z)).project(this.camera)

      return { x: ((point.x + 1) / 2) * clientWidth, y: ((1 - point.y) / 2) * clientHeight }
    })
  }
}

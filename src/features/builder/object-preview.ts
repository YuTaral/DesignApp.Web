import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

import { BUILDER } from "@/lib/constants"
import type { Plan, PlanItem } from "./api"
import { dispose, objectModel } from "./scene-3d"

/**
 * One object in 3D on its own, for the add dialog: lit as the room is, turned all the way round (and over) by dragging,
 * zoomed by the wheel or a pinch. Showing a new version of the object (another type, color, material or size) keeps the
 * angle the user turned it to and fits the camera to its new size.
 */
export class ObjectPreview {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.PerspectiveCamera
  private readonly controls: OrbitControls
  private readonly environment: THREE.Texture
  private readonly onTurn: (degrees: number) => void
  private shown: THREE.Object3D | null = null
  private fitted = false

  /**
   * @param canvas - The canvas to draw on.
   * @param onTurn - Told the angle it is seen from, in degrees round it, after each turn (for the page to show).
   * @throws Error when the browser has no WebGL.
   */
  constructor(canvas: HTMLCanvasElement, onTurn: (degrees: number) => void) {
    const P = BUILDER.preview
    const sun = new THREE.DirectionalLight(BUILDER.scene.sky, P.sun)

    this.onTurn = onTurn
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = BUILDER.scene.exposure
    const generator = new THREE.PMREMGenerator(this.renderer)

    this.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture
    generator.dispose()
    this.scene.environment = this.environment
    this.scene.environmentIntensity = P.environment
    this.scene.add(new THREE.HemisphereLight(BUILDER.scene.sky, BUILDER.scene.ground, P.sky))
    sun.position.set(...P.sunAt)
    this.scene.add(sun)
    this.camera = new THREE.PerspectiveCamera(P.fov, 1, 0.01, 100)
    this.controls = new OrbitControls(this.camera, canvas)
    // All the way round, and over the top and underneath.
    this.controls.minPolarAngle = 0
    this.controls.maxPolarAngle = Math.PI
    this.controls.enablePan = false
    this.controls.addEventListener("change", () => {
      this.draw()
      this.onTurn(Math.round(((THREE.MathUtils.radToDeg(this.controls.getAzimuthalAngle()) % 360) + 360) % 360))
    })
  }

  /**
   * Shows a version of the object, in place of the one shown.
   * @param plan - The room, for its ceiling, light and fittings.
   * @param item - The object as it is chosen in the dialog.
   */
  show(plan: Plan, item: PlanItem) {
    const next = objectModel(plan, item)

    if (this.shown) {
      this.scene.remove(this.shown)
      dispose(this.shown)
    }

    this.shown = next
    this.scene.add(next)
    this.fit()
  }

  /**
   * Fits the drawing to the canvas's size on the page.
   * @param width - Its width, in CSS px.
   * @param height - Its height, in CSS px.
   */
  resize(width: number, height: number) {
    this.renderer.setPixelRatio(window.devicePixelRatio || 1)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / Math.max(1, height)
    this.fit()
  }

  /** Frees the GPU memory and the WebGL context (browsers allow only a few at a time). */
  dispose() {
    if (this.shown) {
      dispose(this.shown)
    }

    this.controls.dispose()
    this.environment.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  /**
   * Puts the camera far enough for the object's height to fit the picture's height and its width the picture's width,
   * seen from the front and a little above at first, afterwards from wherever the user turned it.
   */
  private fit() {
    const P = BUILDER.preview

    if (!this.shown) {
      this.camera.updateProjectionMatrix()

      return
    }

    const size = new THREE.Box3().setFromObject(this.shown).getSize(new THREE.Vector3())
    const across = Math.max(size.x, size.z, 0.1)
    const half = Math.tan(THREE.MathUtils.degToRad(P.fov) / 2)
    const distance = (Math.max(size.y / 2 / half, across / 2 / (half * this.camera.aspect)) + across / 2) * P.margin
    const from = this.fitted
      ? this.camera.position.clone().sub(this.controls.target).normalize()
      : new THREE.Vector3().setFromSphericalCoords(1, P.polar, P.azimuth)

    this.controls.target.set(0, 0, 0)
    this.controls.minDistance = distance * P.closest
    this.controls.maxDistance = distance * P.farthest
    this.camera.position.copy(from.multiplyScalar(distance))
    this.camera.near = distance / 100
    this.camera.far = distance * 10
    this.camera.updateProjectionMatrix()
    this.controls.update()
    this.fitted = true
    this.draw()
  }

  /** Draws the object as the camera sees it now. */
  private draw() {
    this.renderer.render(this.scene, this.camera)
  }
}

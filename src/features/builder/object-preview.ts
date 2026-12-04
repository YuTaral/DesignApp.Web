import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

import { BUILDER, ITEM_SHAPE } from "@/lib/constants"
import type { Plan, PlanItem } from "./api"
import { isWallShape } from "./builder-store"
import { isCeilingLight } from "./lights"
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
  private readonly sun: THREE.DirectionalLight
  private readonly environment: THREE.WebGLRenderTarget
  private readonly floor = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShadowMaterial({ opacity: 0.22, depthWrite: false })
  )
  private readonly onTurn: (degrees: number) => void
  private readonly withPlacement: boolean
  private bounds = new THREE.Box3()
  private context: THREE.Group | null = null
  private shown: THREE.Object3D | null = null
  private fitted = false
  private initialPolar: number = BUILDER.preview.polar

  /**
   * @param canvas - The canvas to draw on.
   * @param onTurn - Told the angle it is seen from, in degrees round it, after each turn (for the page to show).
   * @param withPlacement - Includes surrounding room surfaces when capturing a photo comparison guide.
   * @throws Error when the browser has no WebGL.
   */
  constructor(canvas: HTMLCanvasElement, onTurn: (degrees: number) => void, withPlacement = false) {
    const P = BUILDER.preview
    const sun = new THREE.DirectionalLight(BUILDER.scene.sky, P.sun)

    this.sun = sun
    this.onTurn = onTurn
    this.withPlacement = withPlacement
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = BUILDER.scene.exposure
    const generator = new THREE.PMREMGenerator(this.renderer)

    const studio = new RoomEnvironment()

    this.environment = generator.fromScene(studio, 0.04)
    studio.dispose()
    generator.dispose()
    this.scene.environment = this.environment.texture
    this.scene.environmentIntensity = P.environment
    this.scene.add(new THREE.HemisphereLight(BUILDER.scene.sky, BUILDER.scene.ground, P.sky))
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.002
    sun.position.set(...P.sunAt)
    this.scene.add(sun)
    this.floor.rotation.x = -Math.PI / 2
    this.floor.receiveShadow = true
    this.scene.add(this.floor)
    const rim = new THREE.DirectionalLight("#FFF0D7", 1.1)

    rim.position.set(-2, 3, -3)
    this.scene.add(rim)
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
    const bounds = new THREE.Box3().setFromObject(next)
    const radius = Math.max(0.1, bounds.getBoundingSphere(new THREE.Sphere()).radius)
    const shadow = this.sun.shadow.camera
    const mounted = item.wall != null && isWallShape(item.shape)
    const ceiling = isCeilingLight(item.shape)
    const ceilingView = item.shape === ITEM_SHAPE.Spotlight || item.shape === ITEM_SHAPE.CeilingLamp || (this.withPlacement && ceiling)
    const floorToCeiling = this.withPlacement && /(?:column|pillar)$/i.test(item.label) && Math.abs(item.height / 100 - plan.height) <= 0.01
    const polar = BUILDER.preview.polar
    const initialPolar = ceilingView ? Math.PI - polar * (item.shape === ITEM_SHAPE.Chandelier ? 1 : 0.62)
      : floorToCeiling ? Math.PI / 2 - 0.06 : polar

    if (initialPolar !== this.initialPolar) {
      this.initialPolar = initialPolar
      this.fitted = false
    }

    this.bounds = bounds.clone()
    if (this.withPlacement) {
      this.placeContext(plan, item, next, mounted, ceiling, floorToCeiling)
    }

    // Mounted objects have no shadow underneath them in the isolated preview.
    this.floor.visible = !this.withPlacement && !mounted && !ceiling && item.shape !== ITEM_SHAPE.Lamp
    this.floor.position.y = bounds.min.y - 0.002
    this.floor.scale.setScalar(radius * 6)

    // Keep fine self-shadowing on small fittings as well as full-sized furniture.
    this.sun.position.set(...BUILDER.preview.sunAt).normalize().multiplyScalar(radius * 3)
    Object.assign(shadow, { left: -radius, right: radius, top: radius, bottom: -radius, near: radius, far: radius * 5 })
    shadow.updateProjectionMatrix()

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

    if (this.context) {
      dispose(this.context)
    }

    this.controls.dispose()
    this.environment.dispose()
    this.sun.shadow.dispose()
    this.floor.geometry.dispose()
    this.floor.material.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  /** Places a continuous support surface behind the model without fitting to the surface itself. */
  private placeContext(plan: Plan, item: PlanItem, object: THREE.Object3D, mounted: boolean, ceiling: boolean, floorToCeiling: boolean) {
    if (this.context) {
      this.scene.remove(this.context)
      dispose(this.context)
    }

    const context = new THREE.Group()
    const offset = object.children[0].position
    const span = Math.max(plan.width, plan.length, plan.height) * 12
    const lower = offset.y
    const surface = (color: string, y: number, z: number, pitch: number, receiveShadow = true) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(span, span),
        new THREE.MeshStandardMaterial({ color, roughness: 0.94 }))

      mesh.position.set(0, y, z)
      mesh.rotation.x = pitch
      mesh.receiveShadow = receiveShadow
      context.add(mesh)
    }

    if (ceiling) {
      // The mesh extends past the frame, so it cannot read as a plate linking recessed heads.
      surface(plan.finish.ceilingColor, Math.max(this.bounds.max.y + 0.002, lower + plan.height), 0, Math.PI / 2)
    } else {
      surface(plan.floorColor, lower - 0.002, 0, -Math.PI / 2)
      const wallZ = mounted ? offset.z - 0.002 : this.bounds.min.z - Math.max(0.20, item.depth * 0.005)

      // An isolated shadow on the wall can be mistaken for an extra bracket or shelf panel.
      surface(plan.wallColor, 0, wallZ, 0, false)
      if (mounted) {
        this.bounds.min.y = Math.min(this.bounds.min.y, lower)
      }
      if (floorToCeiling) {
        surface(plan.finish.ceilingColor, lower + plan.height + 0.002, 0, Math.PI / 2)
      }
    }

    this.context = context
    this.scene.add(context)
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

    const size = this.bounds.getSize(new THREE.Vector3())
    const target = this.bounds.getCenter(new THREE.Vector3())
    const half = Math.tan(THREE.MathUtils.degToRad(P.fov) / 2)
    const from = this.fitted
      ? this.camera.position.clone().sub(this.controls.target).normalize()
      : new THREE.Vector3().setFromSphericalCoords(1, this.initialPolar, P.azimuth)

    const right = new THREE.Vector3().crossVectors(this.camera.up, from).normalize()
    const up = new THREE.Vector3().crossVectors(from, right)
    let distance = 0.1

    // Fit all eight corners in perspective, including the near corner of a long chaise.
    for (const x of [-size.x / 2, size.x / 2]) {
      for (const y of [-size.y / 2, size.y / 2]) {
        for (const z of [-size.z / 2, size.z / 2]) {
          const corner = new THREE.Vector3(x, y, z)
          const extent = Math.max(Math.abs(corner.dot(right)) / this.camera.aspect, Math.abs(corner.dot(up)))

          distance = Math.max(distance, corner.dot(from) + P.margin * extent / half)
        }
      }
    }

    this.controls.target.copy(target)
    this.controls.minDistance = distance * P.closest
    this.controls.maxDistance = distance * P.farthest
    this.camera.position.copy(target).addScaledVector(from, distance)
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

import { BUILDER } from "@/lib/constants"

const O = BUILDER.orbit

/** A point on the canvas, in CSS pixels. */
type ScreenPoint = { x: number; y: number }

/**
 * Marks an area on the Orbit view for a moment: an overlay canvas draws the area's outline and fill, pulsing and then
 * fading out. The area is asked for on every frame, so it stays on its place while the camera moves.
 */
export class OrbitMarker {
  private readonly overlay: HTMLCanvasElement
  private readonly outline: () => ScreenPoint[] | null
  private frame = 0
  private started = 0

  /**
   * @param overlay - The canvas laid over the Orbit canvas (it ignores the pointer).
   * @param outline - The marked area's corners on screen, or null when there is none to show.
   */
  constructor(overlay: HTMLCanvasElement, outline: () => ScreenPoint[] | null) {
    this.overlay = overlay
    this.outline = outline
  }

  /** Starts the mark over, for {@link BUILDER.orbit.markMs}. */
  start() {
    this.started = performance.now()

    if (!this.frame) {
      this.frame = requestAnimationFrame(this.tick)
    }
  }

  /** Stops the mark and clears the overlay. */
  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.clear()
  }

  /** Draws one frame, and asks for the next until the mark has run its time. */
  private tick = () => {
    const elapsed = (performance.now() - this.started) / O.markMs

    this.frame = 0

    if (elapsed >= 1) {
      this.clear()

      return
    }

    this.draw(elapsed)
    this.frame = requestAnimationFrame(this.tick)
  }

  /**
   * Paints the area at this point of the mark's time.
   * @param elapsed - How far the mark has run, from 0 to 1.
   */
  private draw(elapsed: number) {
    const corners = this.outline()
    const context = this.overlay.getContext("2d")

    if (!context) {
      return
    }

    const ratio = window.devicePixelRatio || 1
    const width = this.overlay.clientWidth
    const height = this.overlay.clientHeight
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Three pulses that die away; with reduced motion, a steady mark that fades.
    const pulse = still ? 1 : 0.55 + 0.45 * Math.cos(elapsed * O.markPulses * Math.PI * 2)
    const strength = (1 - elapsed ** 2) * pulse
    const color = getComputedStyle(this.overlay).getPropertyValue("--primary").trim() || "#e8743b"

    if (this.overlay.width !== Math.round(width * ratio) || this.overlay.height !== Math.round(height * ratio)) {
      this.overlay.width = Math.round(width * ratio)
      this.overlay.height = Math.round(height * ratio)
    }

    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, width, height)

    if (!corners || corners.length < 3) {
      return
    }

    context.beginPath()
    corners.forEach(({ x, y }, index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)))
    context.closePath()
    context.globalAlpha = 0.3 * strength
    context.fillStyle = color
    context.fill()
    context.globalAlpha = Math.min(1, strength * 1.4)
    context.lineWidth = 3
    context.lineJoin = "round"
    context.strokeStyle = color
    context.shadowColor = color
    context.shadowBlur = 14 * strength
    context.stroke()
    context.globalAlpha = 1
    context.shadowBlur = 0
  }

  /** Wipes the overlay. */
  private clear() {
    this.overlay.getContext("2d")?.clearRect(0, 0, this.overlay.width, this.overlay.height)
  }
}

import { BUILDER } from "@/lib/constants"

/** A point on the canvas, in CSS pixels. */
type ScreenPoint = { x: number; y: number }

/**
 * Brings one area of the Orbit view into focus: the whole canvas is blurred and softened, and a second canvas laid over
 * it repeats the area's silhouette from the sharp picture. The silhouette is asked for again whenever the view is
 * drawn, so the sharp part stays on its place while the camera moves.
 */
export class OrbitFocus {
  private readonly source: HTMLCanvasElement
  private readonly overlay: HTMLCanvasElement
  private readonly outline: () => ScreenPoint[] | null

  /**
   * @param source - The Orbit canvas, which is blurred while an area is in focus.
   * @param overlay - The canvas laid over it (it ignores the pointer), where the sharp area is drawn.
   * @param outline - The area's silhouette on screen, or null when there is none to focus on.
   */
  constructor(source: HTMLCanvasElement, overlay: HTMLCanvasElement, outline: () => ScreenPoint[] | null) {
    this.source = source
    this.overlay = overlay
    this.outline = outline
  }

  /** Draws the sharp area from the picture just rendered; with no area, the view is sharp all over. */
  refresh() {
    const corners = this.outline()
    const context = this.overlay.getContext("2d")
    const { width, height, clientWidth } = this.source

    if (!corners || corners.length < 3 || !context || !clientWidth) {
      this.stop()

      return
    }

    const scale = width / clientWidth

    if (this.overlay.width !== width || this.overlay.height !== height) {
      this.overlay.width = width
      this.overlay.height = height
    }

    this.source.style.filter = `blur(${BUILDER.orbit.focusBlur}px) brightness(${BUILDER.orbit.focusDim})`
    context.clearRect(0, 0, width, height)
    context.save()
    context.beginPath()
    corners.forEach(({ x, y }, index) => (index === 0 ? context.moveTo(x * scale, y * scale) : context.lineTo(x * scale, y * scale)))
    context.closePath()
    context.clip()
    context.drawImage(this.source, 0, 0)
    context.restore()
  }

  /** Makes the whole view sharp again. */
  stop() {
    this.source.style.filter = ""
    this.overlay.getContext("2d")?.clearRect(0, 0, this.overlay.width, this.overlay.height)
  }
}

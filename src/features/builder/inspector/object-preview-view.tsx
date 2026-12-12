import { useEffect, useRef, useState, type PointerEvent } from "react"
import { Rotate3dIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { LIMITS } from "@/lib/constants"
import type { Plan, PlanItem } from "../types"
import { ObjectPreview } from "../scene/object-preview"
import { wallName } from "../room/room-outline"

/** Module selection shared with the fitted-kitchen fields. */
type KitchenPicking = { selected: readonly number[]; onPick: (index: number, toggle: boolean) => void; onClear: () => void }

/**
 * The object being added, in 3D in the middle of the dialog, drawn as the room will draw it and redrawn as its type,
 * color, material or size changes. Dragging turns it all the way round (and over), the wheel or a pinch zooms. Without
 * WebGL it says so, and the dialog works as before.
 * @param props.plan - The room, for its light and fittings.
 * @param props.item - The object as it is chosen in the dialog.
 * @param props.wallContext - Include the selected wall and its contents.
 * @param props.replaced - The saved item replaced by the draft in the preview.
 * @param props.kitchenPicking - Enables selecting fitted-kitchen modules in the preview.
 */
export function ObjectPreviewView({ plan, item, wallContext = false, replaced, kitchenPicking }: {
  plan: Plan
  item: PlanItem
  wallContext?: boolean
  replaced?: PlanItem
  kitchenPicking?: KitchenPicking
}) {
  const frame = useRef<HTMLElement>(null)
  const preview = useRef<ObjectPreview | null>(null)
  const shown = useRef(0)
  const [failed] = useState(noWebGL)
  const [angle, setAngle] = useState(0)
  const [toggleMode, setToggleMode] = useState(false)
  const tap = useRef<{ id: number; x: number; y: number } | null>(null)
  const selected = kitchenPicking?.selected

  // The viewer lives as long as the dialog, on a canvas of its own (its WebGL context is given back when it goes, so a
  // canvas can't be used twice), fitted to its box whenever the box changes size.
  useEffect(() => {
    const box = frame.current

    if (!box) {
      return
    }

    const element = document.createElement("canvas")

    element.className = "block h-56 w-full cursor-grab touch-none active:cursor-grabbing sm:h-72"
    box.prepend(element)
    const viewer = new ObjectPreview(element, setAngle)
    const fit = new ResizeObserver(() => viewer.resize(element.clientWidth, element.clientHeight))

    preview.current = viewer
    fit.observe(element)

    return () => {
      fit.disconnect()
      viewer.dispose()
      element.remove()
      preview.current = null
    }
  }, [])

  // Each new version of the object replaces the one shown, keeping the angle it is seen from.
  useEffect(() => {
    if (!preview.current) {
      return
    }

    const label = wallContext && item.wall != null ? wallName(plan, item.wall) + " in 3D: drag to look around, scroll or pinch to zoom"
      : item.kitchen ? "Fitted kitchen in 3D: click a module to select it, drag to turn, scroll or pinch to zoom"
        : "The object in 3D: drag to turn it, scroll or pinch to zoom"

    frame.current?.querySelector("canvas")?.setAttribute("aria-label", label)
    preview.current.show(plan, item, wallContext ? { replaced } : undefined)
    shown.current++

    // How many versions it has shown, for the end-to-end passes to tell it redrew.
    if (frame.current) {
      frame.current.dataset.previewVersion = String(shown.current)
    }
  }, [plan, item, wallContext, replaced])

  useEffect(() => {
    if (selected) {
      preview.current?.highlightKitchenModules(selected)
    }
  }, [selected, plan, item, wallContext, replaced])

  /** Orbiting and pinching cancel the tap so they never change the selected modules. */
  const start = (event: PointerEvent<HTMLElement>) => {
    tap.current = kitchenPicking && event.isPrimary && event.button === 0
      ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
  }
  const move = (event: PointerEvent<HTMLElement>) => {
    const point = tap.current

    if (point && Math.hypot(event.clientX - point.x, event.clientY - point.y) > LIMITS.tapSlop) {
      tap.current = null
    }
  }
  const finish = (event: PointerEvent<HTMLElement>) => {
    const point = tap.current

    tap.current = null
    if (point?.id !== event.pointerId || Math.hypot(event.clientX - point.x, event.clientY - point.y) > LIMITS.tapSlop) {
      return
    }

    const picked = preview.current?.pickKitchenModule(event.clientX, event.clientY)

    if (picked !== undefined) {
      kitchenPicking?.onPick(picked, toggleMode || event.ctrlKey || event.metaKey)
    }
  }

  if (failed) {
    return <p className="rounded-xl border bg-muted/40 p-4 text-center text-sm text-muted-foreground">This browser can't show the object in 3D.</p>
  }

  return (
    <div className="space-y-2">
      <figure className="relative overflow-hidden rounded-xl border bg-gradient-to-b from-[#eeece8] via-[#f5f3ef] to-[#ddd9d2] dark:from-[#3b3733] dark:via-[#46413c] dark:to-[#2a2724] data-[large-preview]:[&>canvas]:h-[clamp(16rem,42dvh,26rem)] lg:data-[large-preview]:[&>canvas]:h-[clamp(19rem,calc(100dvh-21rem),44rem)]"
        data-large-preview={kitchenPicking || item.wall != null ? "" : undefined} data-object-preview data-preview-wall={wallContext ? item.wall : undefined} data-preview-angle={angle} ref={frame}
        onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={() => { tap.current = null }}>
        <figcaption className="pointer-events-none absolute top-2 right-2 flex items-center gap-1.5 rounded-full bg-background/80 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur-sm">
          <Rotate3dIcon className="size-3.5" aria-hidden />
          {wallContext ? "Drag to look around · zoom in" : "Drag to turn · scroll to zoom"}
        </figcaption>
      </figure>
      {kitchenPicking && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground sm:hidden">Tap a module in 3D to select it.</p>
          <p className="hidden text-xs text-muted-foreground sm:block">Click a module in 3D. Ctrl or ⌘-click to add or remove it.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" className="min-h-11 sm:min-h-0" variant={toggleMode ? "secondary" : "outline"} aria-pressed={toggleMode}
              onClick={() => setToggleMode(!toggleMode)} data-kitchen-multi-select>
              Select multiple
            </Button>
            <Button type="button" size="sm" className="min-h-11 sm:min-h-0" variant="outline" disabled={!kitchenPicking.selected.length}
              onClick={kitchenPicking.onClear} data-kitchen-unselect>
              Unselect
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Whether the browser can't draw in 3D: a WebGL test context is asked for, then given back at once. */
function noWebGL() {
  const context = document.createElement("canvas").getContext("webgl2")

  context?.getExtension("WEBGL_lose_context")?.loseContext()

  return !context
}

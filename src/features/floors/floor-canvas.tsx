import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"

import { ZoomButtons } from "@/components/zoom-buttons"
import { useViewZoom, type Frame } from "@/features/builder/hooks/use-view-zoom"
import type { OutlinePoint, Plan } from "@/features/builder/types"
import { FLOOR_PLAN } from "@/lib/constants"
import { boxOf, bounds, overlapping, snap, type Box } from "./floor-geometry"
import { FloorRoom } from "./floor-room"
import type { FloorPlace } from "./types"
import { t } from "@/lib/i18n"

/** A room being dragged: where the pointer holds it, its place so far and the drawing's frame, held still meanwhile. */
type Drag = { pointer: number; grab: OutlinePoint; place: FloorPlace; frame: Frame; moved: boolean; from: OutlinePoint }

/**
 * The plan view of a floor: its rooms, dragged to sit next to each other (their edges snap), or moved with the arrow
 * keys once chosen.
 * @param props.floorId - The floor; a change shows it whole.
 * @param props.name - Its name, for screen readers.
 * @param props.rooms - Each room with its place.
 * @param props.chosen - The chosen room's plan id.
 * @param props.onChoose - Chooses a room, or none.
 * @param props.onPlace - A room was moved.
 * @param props.onOpen - A room was clicked, not dragged.
 * @param props.stairwells - Where the staircase of the floor below comes up through this floor, outlined and named.
 */
export function FloorCanvas({
  floorId,
  name,
  rooms,
  chosen,
  onChoose,
  onPlace,
  onOpen,
  stairwells = [],
}: {
  floorId: string
  name: string
  rooms: { plan: Plan; place: FloorPlace }[]
  chosen: string | null
  onChoose: (planId: string | null) => void
  onPlace: (place: FloorPlace) => void
  onOpen?: (planId: string) => void
  stairwells?: Box[]
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const blurId = `floor-blur-${useId().replace(/:/g, "")}`
  const [drag, setDrag] = useState<Drag | null>(null)
  // The drawing's size on the screen, so names are written at the same size on every screen.
  const [size, setSize] = useState({ width: 0, height: 0 })
  const shown = rooms.map((room) => (drag && room.place.planId === drag.place.planId ? { ...room, place: drag.place } : room))
  const around = bounds(shown.map(({ plan, place }) => boxOf(plan, place))) ?? { x: 0, y: 0, ...FLOOR_PLAN.empty }
  const whole = drag?.frame ?? {
    x: around.x - FLOOR_PLAN.margin,
    y: around.y - FLOOR_PLAN.margin,
    width: around.width + 2 * FLOOR_PLAN.margin,
    height: around.height + 2 * FLOOR_PLAN.margin,
  }
  const zoom = useViewZoom(whole, svgRef, floorId)
  const { frame } = zoom
  const perCm = Math.min(size.width / frame.width, size.height / frame.height)
  const text = perCm > 0 ? FLOOR_PLAN.textPx / perCm : FLOOR_PLAN.textPx
  const overlaps = overlapping(shown)

  useLayoutEffect(() => {
    const svg = svgRef.current!
    const observer = new ResizeObserver(() => setSize({ width: svg.clientWidth, height: svg.clientHeight }))

    observer.observe(svg)

    return () => observer.disconnect()
  }, [])

  /** A screen point on the floor, in centimetres. */
  const toPlan = (event: ReactPointerEvent) => {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svgRef.current!.getScreenCTM()!.inverse())

    return { x: point.x, y: point.y }
  }

  /** Chooses a room and starts dragging it. */
  const start = (event: ReactPointerEvent, place: FloorPlace) => {
    const at = toPlan(event)

    event.stopPropagation()
    svgRef.current!.setPointerCapture(event.pointerId)
    onChoose(place.planId)
    setDrag({ pointer: event.pointerId, grab: { x: at.x - place.x, y: at.y - place.y }, place, frame, moved: false, from: { x: event.clientX, y: event.clientY } })
  }

  /** Moves the dragged room with the pointer, snapping to its neighbours. */
  const move = (event: ReactPointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) {
      return
    }

    const at = toPlan(event)
    const dragged = rooms.find((room) => room.place.planId === drag.place.planId)

    if (!dragged) {
      return
    }

    const moved = { ...drag.place, x: at.x - drag.grab.x, y: at.y - drag.grab.y }
    const others = rooms.filter((room) => room !== dragged).map(({ plan, place }) => boxOf(plan, place))
    const landed = snap(boxOf(dragged.plan, moved), others)

    setDrag({ ...drag, place: { ...moved, ...landed }, moved: true })
  }

  /** Lets the dragged room go where it is. */
  const end = (event: ReactPointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) {
      return
    }

    const before = rooms.find((room) => room.place.planId === drag.place.planId)?.place

    if (drag.moved && before && (before.x !== drag.place.x || before.y !== drag.place.y)) {
      onPlace(drag.place)
    }

    // A press that didn't travel is a click, which opens the room.
    if (event.type === "pointerup" && Math.hypot(event.clientX - drag.from.x, event.clientY - drag.from.y) < FLOOR_PLAN.clickPx) {
      onOpen?.(drag.place.planId)
    }

    setDrag(null)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const room = rooms.find((r) => r.place.planId === chosen)
    const step = event.shiftKey ? FLOOR_PLAN.fineStep : FLOOR_PLAN.step
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const by = arrows[event.key]

    if (event.key === "Escape") {
      onChoose(null)
    }

    if (!room || !by) {
      return
    }

    event.preventDefault()
    onPlace({ ...room.place, x: room.place.x + by[0], y: room.place.y + by[1] })
  }

  return (
    <div className="relative size-full">
      <svg
        ref={svgRef}
        viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
        className="size-full touch-none select-none rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ cursor: zoom.scale > 1 ? "grab" : undefined }}
        role="application"
        tabIndex={0}
        aria-label={t("photos.floorPlanOf", { name })}
        data-floor-canvas
        onKeyDown={onKeyDown}
        onPointerDown={zoom.down}
        onPointerMove={(event) => zoom.moveOn(event, move)}
        onPointerUp={(event) => zoom.endOn(event, end, () => onChoose(null))}
        onPointerCancel={(event) => zoom.endOn(event, end)}
      >
        <defs>
          <filter id={blurId} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation={FLOOR_PLAN.blur} />
          </filter>
        </defs>
        {shown.map(({ plan, place }) => (
          <FloorRoom
            key={plan.id}
            plan={plan}
            place={place}
            chosen={chosen === plan.id}
            overlaps={overlaps.has(plan.id)}
            dimmed={chosen !== null && chosen !== plan.id}
            blur={blurId}
            text={text}
            onDown={(event) => start(event, place)}
          />
        ))}
        {stairwells.map((well, index) => (
          <g key={index} className="pointer-events-none" data-stairwell>
            <rect x={well.x} y={well.y} width={well.width} height={well.height} fill="none" strokeWidth={4} strokeDasharray="14 9" className="stroke-foreground/70" />
            <text
              x={well.x + well.width / 2}
              y={well.y + text}
              fontSize={text * 0.8}
              fontWeight="600"
              textAnchor="middle"
              className="fill-foreground"
              style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: text / 5, strokeOpacity: 0.85 }}
            >
              {t("photos.stairsDown")}
            </text>
          </g>
        ))}
      </svg>
      <ZoomButtons zoom={zoom.scale} onStep={zoom.step} onFit={zoom.fit} fitLabel={t("zoom.fitFloor")} />
    </div>
  )
}

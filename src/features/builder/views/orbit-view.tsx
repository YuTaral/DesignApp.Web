import { useLayoutEffect, useRef, useState, type RefObject } from "react"
import { MaximizeIcon, RotateCcwIcon, RotateCwIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BUILDER, MESSAGES } from "@/lib/constants"
import { RoomOrbit, type OrbitPose, type OrbitSubject } from "../scene/room-orbit"

/**
 * Interactive cutaway of a room, or of a floor's rooms, with mouse, touch and keyboard controls.
 * @param props.subject - The current room, or a floor's rooms where they stand.
 * @param props.pose - The orbit to restore after a trip to another view.
 */
export function OrbitView({ subject, pose }: { subject: OrbitSubject; pose: RefObject<OrbitPose | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const viewer = useRef<RoomOrbit | null>(null)
  const [zoom, setZoom] = useState(1)
  const [failed, setFailed] = useState(false)

  useLayoutEffect(() => {
    if (!canvas.current) {
      return
    }

    let orbit: RoomOrbit

    try {
      orbit = new RoomOrbit(canvas.current, pose.current, (next) => {
        pose.current = next
        setZoom(Math.round(next.zoom * 100) / 100)
      })
    } catch {
      const report = requestAnimationFrame(() => setFailed(true))

      return () => cancelAnimationFrame(report)
    }

    viewer.current = orbit

    return () => {
      viewer.current = null
      orbit.dispose()
    }
  }, [pose])

  useLayoutEffect(() => {
    viewer.current?.show(subject)
  }, [subject, pose])

  if (failed) {
    return <p className="p-3 text-center text-sm text-muted-foreground" role="status">{MESSAGES.guideFailed}</p>
  }

  return (
    <div className="flex h-full flex-col items-center gap-1 px-2 pb-2" data-room-orbit>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label={`Orbit the ${Array.isArray(subject) ? "floor" : "room"}. Use the arrow keys to rotate, plus and minus to zoom, or Home to reset.`}
        data-orbit-canvas
        className="min-h-0 w-full flex-1 touch-none cursor-grab rounded-xl bg-muted/50 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
        onKeyDown={(event) => {
          const orbit = viewer.current

          switch (event.key) {
            case "ArrowLeft":
              orbit?.turn("left")
              break
            case "ArrowRight":
              orbit?.turn("right")
              break
            case "ArrowUp":
              orbit?.turn("up")
              break
            case "ArrowDown":
              orbit?.turn("down")
              break
            case "+":
            case "=":
              orbit?.zoom(true)
              break
            case "-":
              orbit?.zoom(false)
              break
            case "Home":
              orbit?.reset()
              break
            default:
              return
          }

          event.preventDefault()
        }}
      />
      <div className="flex flex-wrap justify-center gap-0.5 sm:gap-1" role="group" aria-label="Orbit camera controls">
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Rotate left" onClick={() => viewer.current?.turn("left")}>
          <RotateCcwIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Rotate right" onClick={() => viewer.current?.turn("right")}>
          <RotateCwIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Zoom out" disabled={zoom <= BUILDER.orbit.minZoom} onClick={() => viewer.current?.zoom(false)}>
          <ZoomOutIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Zoom in" disabled={zoom >= BUILDER.orbit.maxZoom} onClick={() => viewer.current?.zoom(true)}>
          <ZoomInIcon />
        </Button>
        <Button type="button" variant="outline" className="h-11 max-[360px]:w-11 max-[360px]:px-0" aria-label="Reset view" onClick={() => viewer.current?.reset()}>
          <MaximizeIcon className="hidden max-[360px]:block" />
          <span className="max-[360px]:sr-only">Reset view</span>
        </Button>
      </div>
    </div>
  )
}

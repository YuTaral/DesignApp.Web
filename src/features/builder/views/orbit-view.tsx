import { useLayoutEffect, useRef, useState, type RefObject } from "react"
import { ArrowLeftIcon, ArrowRightIcon, MaximizeIcon, RotateCcwIcon, RotateCwIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BUILDER, MESSAGES } from "@/lib/constants"
import { RoomOrbit, type OrbitPose, type OrbitSubject } from "../scene/room-orbit"
import { t } from "@/lib/i18n"

/**
 * Interactive cutaway of a room, or of a floor's rooms, with mouse, touch and keyboard controls.
 * @param props.subject - The current room, or a floor's rooms where they stand.
 * @param props.pose - The orbit to restore after a trip to another view.
 * @param props.marked - The plan of a floor's room to mark for a moment on the floor (the selected room); null for none.
 */
export function OrbitView({ subject, pose, marked = null }: { subject: OrbitSubject; pose: RefObject<OrbitPose | null>; marked?: string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const viewer = useRef<RoomOrbit | null>(null)
  const [zoom, setZoom] = useState(1)
  const [failed, setFailed] = useState(false)

  useLayoutEffect(() => {
    if (!canvas.current) {
      return
    }

    let orbit: RoomOrbit

    try {
      orbit = new RoomOrbit(
        canvas.current,
        pose.current,
        (next) => {
          pose.current = next
          setZoom(Math.round(next.zoom * 100) / 100)
        },
        overlay.current
      )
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

  // Declared after `show`, so on arriving the room is already drawn when its mark starts.
  useLayoutEffect(() => {
    viewer.current?.mark(marked)
  }, [marked])

  if (failed) {
    return <p className="p-3 text-center text-sm text-muted-foreground" role="status">{MESSAGES.guideFailed}</p>
  }

  return (
    <div className="flex h-full flex-col items-center gap-1 px-2 pb-2" data-room-orbit>
      <div className="relative min-h-0 w-full flex-1">
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label={t(Array.isArray(subject) ? "builder.orbitFloor" : "builder.orbitRoom")}
          data-orbit-canvas
          className="size-full touch-none cursor-grab rounded-xl bg-muted/50 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
          onKeyDown={(event) => {
            const orbit = viewer.current

            switch (event.key) {
              case "ArrowLeft":
                if (event.shiftKey) {
                  orbit?.pan("left")
                } else {
                  orbit?.turn("left")
                }

                break
              case "ArrowRight":
                if (event.shiftKey) {
                  orbit?.pan("right")
                } else {
                  orbit?.turn("right")
                }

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
        <canvas ref={overlay} aria-hidden className="pointer-events-none absolute inset-0 size-full rounded-xl" data-orbit-mark />
      </div>
      <div className="flex flex-wrap justify-center gap-0.5 sm:gap-1" role="group" aria-label={t("builder.orbitCameraControls")}>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t("builder.rotateLeft")} onClick={() => viewer.current?.turn("left")}>
          <RotateCcwIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t("builder.rotateRight")} onClick={() => viewer.current?.turn("right")}>
          <RotateCwIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t("builder.moveLeft")} onClick={() => viewer.current?.pan("left")}>
          <ArrowLeftIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t("builder.moveRight")} onClick={() => viewer.current?.pan("right")}>
          <ArrowRightIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t("builder.zoomOut")} disabled={zoom <= BUILDER.orbit.minZoom} onClick={() => viewer.current?.zoom(false)}>
          <ZoomOutIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t("builder.zoomIn")} disabled={zoom >= BUILDER.orbit.maxZoom} onClick={() => viewer.current?.zoom(true)}>
          <ZoomInIcon />
        </Button>
        <Button type="button" variant="outline" className="h-11 max-[360px]:w-11 max-[360px]:px-0" aria-label={t("builder.resetView")} onClick={() => viewer.current?.reset()}>
          <MaximizeIcon className="hidden max-[360px]:block" />
          <span className="max-[360px]:sr-only">{t("builder.resetView")}</span>
        </Button>
      </div>
    </div>
  )
}

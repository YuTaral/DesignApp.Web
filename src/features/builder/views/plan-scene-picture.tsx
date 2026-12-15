import { useLayoutEffect, useRef, useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { MESSAGES } from "@/lib/constants"
import type { Plan } from "../types"
import { wallName } from "../room/room-outline"
import { usePlanScene } from "../hooks/use-plan-scene"
import { t } from "@/lib/i18n"

/**
 * The words for where a room's picture looks.
 * @param plan - The room.
 */
function facingOf(plan: Plan) {
  return t("builder.lookingAtWall", { wall: wallName(plan, plan.view).toLowerCase() })
}

/**
 * A still picture of a built room in 3D, as its photo would be seen, in a 4:3 frame.
 * @param props.plan - The room; a placeholder is shown until it is loaded.
 */
export function PlanScenePicture({ plan }: { plan: Plan | undefined }) {
  const { canvasRef, sceneRef, failed } = usePlanScene()
  const boxRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const facing = plan ? facingOf(plan) : ""

  // The picture fills its 4:3 box, measured again on every resize.
  useLayoutEffect(() => {
    const box = boxRef.current

    if (!box) {
      return
    }

    const measure = () => {
      setSize({ width: box.clientWidth, height: box.clientHeight })
    }
    const observer = new ResizeObserver(measure)

    measure()
    observer.observe(box)

    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (plan && sceneRef.current && size.width > 0) {
      sceneRef.current.render(plan, size.width, size.height)
    }
  }, [plan, size, sceneRef])

  return (
    // Framed like the photos it stands in for: as wide as the card allows, and no taller than 60% of the screen.
    <div className="overflow-hidden rounded-2xl border bg-muted">
      <div ref={boxRef} className="relative mx-auto aspect-[4/3] w-full max-w-[80dvh]">
        {failed ? (
          <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted-foreground">{MESSAGES.guideFailed}</p>
        ) : (
          <>
            {!plan && <Skeleton className="absolute inset-0 rounded-none" />}
            <canvas ref={canvasRef} role="img" aria-label={t("builder.roomIn3d", { name: t("photos.theRoom") }) + facing} className="block size-full" data-plan-preview-canvas />
          </>
        )}
      </div>
    </div>
  )
}

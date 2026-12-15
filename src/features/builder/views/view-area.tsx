import { cn } from "cn"

import { PaintFirst } from "@/components/paint-first"
import { BUILDER } from "@/lib/constants"
import type { Plan } from "../types"
import { PlanCanvas } from "./plan-canvas"
import { RoomView } from "./room-view"
import { View3d } from "./view-3d"
import { ViewChoice } from "./view-choice"
import { ViewStage, type BuilderView } from "./view-tabs"
import { WallView } from "./wall-view"
import { t } from "@/lib/i18n"

/**
 * The box under the builder's tabs: the plan (with the photo's view under it), one wall straight on, the ceiling, or the
 * 3D view. Slow views show a loader first.
 * @param props.plan - The room as shown.
 * @param props.view - The view shown.
 * @param props.wall - The wall the Wall tab shows.
 * @param props.shaping - Whether room shape mode is on (plan only).
 * @param props.onWall - Shows another wall.
 * @param props.onOpen - Opens a view.
 */
export function ViewArea({
  plan,
  view,
  wall,
  shaping,
  onWall,
  onOpen,
}: {
  plan: Plan
  view: BuilderView
  wall: number
  shaping: boolean
  onWall: (wall: number) => void
  onOpen: (view: BuilderView) => void
}) {
  return (
    <div className={cn("relative min-h-80 flex-1 overflow-hidden rounded-2xl border bg-muted/40 p-2 shadow-soft lg:min-h-0", (view === "3d" || view === "ceiling") && "min-h-[28rem]", view === "3d" && "max-[430px]:min-h-[32rem]")}>
      <ViewStage view={view}>
        {view === "plan" ? (
          // The plan, and under it the view the photo takes (marked on the plan), as under the 3D view.
          <div className="flex size-full flex-col gap-3">
            <div className="min-h-0 flex-1">
              <PlanCanvas
                plan={plan}
                shaping={shaping}
                onWall={(next) => {
                  onWall(next)
                  onOpen("wall")
                }}
              />
            </div>
            {!shaping && (
              <div className="pb-2" data-plan-view-choice>
                <ViewChoice plan={plan} place="view" />
              </div>
            )}
          </div>
        ) : view === "wall" ? (
          <PaintFirst label={t("builder.openingTheWallView")}>
            <WallView plan={plan} wall={wall} onWall={onWall} />
          </PaintFirst>
        ) : view === "ceiling" ? (
          <PaintFirst label={t("builder.openingTheCeilingView")}>
            <View3d plan={plan} tilt={BUILDER.scene.ceilingTilt} />
          </PaintFirst>
        ) : (
          <RoomView key={plan.id} plan={plan} />
        )}
      </ViewStage>
    </div>
  )
}

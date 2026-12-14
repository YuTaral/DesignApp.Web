import { useState } from "react"
import { BoxIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { usePlan } from "../api"
import { EditPlanDialog } from "../inspector/edit-plan-dialog"
import { wallName } from "../room/room-outline"
import { PlanScenePicture } from "./plan-scene-picture"

/**
 * A built room in 3D as it was last saved, seen as its photo would be, without changing it; with a way into the room
 * builder to change it, which first asks whether the photos generated there replace the room or add one. Shown in place
 * of the room's photos on a design's page.
 * @param props.planId - The room's plan.
 * @param props.roomId - The room.
 * @param props.label - The room's name on the page, such as "Room 2".
 * @param props.canAdd - Whether the design has space for another room.
 */
export function PlanPreview({ planId, roomId, label, canAdd }: { planId: string; roomId: string; label: string; canAdd: boolean }) {
  const plan = usePlan(planId).data
  const [asking, setAsking] = useState(false)
  const facing = plan ? `, looking at the ${wallName(plan, plan.view).toLowerCase()}` : ""

  return (
    <figure className="flex min-w-0 flex-col gap-2" data-plan-preview>
      <figcaption className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="min-w-0 flex-1">
          {plan?.name || "The room"} in 3D{facing}
        </span>
        <Button size="sm" onClick={() => setAsking(true)} data-edit-in-3d>
          <BoxIcon data-icon="inline-start" />
          Edit in 3D
        </Button>
      </figcaption>
      <PlanScenePicture plan={plan} />
      <EditPlanDialog open={asking} onOpenChange={setAsking} planId={planId} roomId={roomId} label={label} canAdd={canAdd} />
    </figure>
  )
}

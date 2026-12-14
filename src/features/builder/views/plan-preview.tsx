import { Link } from "@tanstack/react-router"
import { BoxIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ROUTES } from "@/lib/constants"
import { usePlan } from "../api"
import { wallName } from "../room/room-outline"
import { PlanScenePicture } from "./plan-scene-picture"

/**
 * A built room in 3D as it was last saved, seen as its photo would be, without changing it; with a way into the room
 * builder to change it (photos generated there replace the room's). Shown in place of the room's photos on a design's
 * page.
 * @param props.planId - The room's plan.
 */
export function PlanPreview({ planId }: { planId: string }) {
  const plan = usePlan(planId).data
  const facing = plan ? `, looking at the ${wallName(plan, plan.view).toLowerCase()}` : ""

  return (
    <figure className="flex min-w-0 flex-col gap-2" data-plan-preview>
      <figcaption className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="min-w-0 flex-1">
          {plan?.name || "The room"} in 3D{facing}
        </span>
        <Button size="sm" asChild>
          <Link to={ROUTES.plan} params={{ planId }} data-edit-in-3d>
            <BoxIcon data-icon="inline-start" />
            Edit in 3D
          </Link>
        </Button>
      </figcaption>
      <PlanScenePicture plan={plan} />
    </figure>
  )
}

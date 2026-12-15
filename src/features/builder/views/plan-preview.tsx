import { Link } from "@tanstack/react-router"
import { BoxIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ROUTES } from "@/lib/constants"
import { usePlan } from "../api"
import { wallName } from "../room/room-outline"
import { PlanScenePicture } from "./plan-scene-picture"
import { t } from "@/lib/i18n"

/**
 * A built room in 3D as it was last saved, seen as its photo would be, without changing it; with a way into the room
 * builder to change it (photos generated there replace the room's). Shown in place of the room's photos on a design's
 * page.
 * @param props.planId - The room's plan.
 */
export function PlanPreview({ planId }: { planId: string }) {
  const plan = usePlan(planId).data
  const facing = plan ? t("builder.lookingAtWall", { wall: wallName(plan, plan.view).toLowerCase() }) : ""

  return (
    <figure className="flex min-w-0 flex-col gap-2" data-plan-preview>
      <figcaption className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="min-w-0 flex-1">
          {t("builder.roomIn3d", { name: plan?.name || t("photos.theRoom") })}{facing}
        </span>
        <Button size="sm" asChild>
          <Link to={ROUTES.plan} params={{ planId }} data-edit-in-3d>
            <BoxIcon data-icon="inline-start" />
            {t("builder.editIn3d")}
          </Link>
        </Button>
      </figcaption>
      <PlanScenePicture plan={plan} />
    </figure>
  )
}

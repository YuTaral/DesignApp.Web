import { useMutation } from "@tanstack/react-query"
import { BoxIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { errorMessage } from "@/lib/api"
import { isRepeatClick } from "@/lib/utils"
import { buildPlanFromRoom } from "../api"
import type { DesignChoice } from "../types"
import { useOpenPhotoPlan } from "../hooks/use-open-photo-plan"
import { SwatchFan } from "@/components/swatch-fan"
import { t } from "@/lib/i18n"

/**
 * "Build in 3D" for a room that has only its photo (an upload, a sample room): the AI reads the photo into a room plan,
 * which opens in the builder; says what was left out, if anything.
 * @param props.roomId - The room.
 * @param props.choice - The design the plan's photos go into; none when empty.
 * @param props.size - The button's size.
 */
export function BuildFromPhotoButton({ roomId, choice = {}, size = "sm" }: { roomId: string; choice?: DesignChoice; size?: "sm" | "lg" }) {
  const openPlan = useOpenPhotoPlan()
  const build = useMutation({
    mutationFn: () => buildPlanFromRoom(roomId, choice),
    onSuccess: openPlan,
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <Button size={size} disabled={build.isPending} onClick={(event) => !isRepeatClick(event) && build.mutate()} data-build-from-photo>
      {build.isPending ? <SwatchFan icon="inline-start" /> : <BoxIcon data-icon="inline-start" />}
      {build.isPending ? t("home.readingTheRoom2") : t("builder.buildIn3d")}
    </Button>
  )
}

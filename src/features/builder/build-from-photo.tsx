import { useMutation } from "@tanstack/react-query"
import { BoxIcon, LoaderCircleIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { errorMessage } from "@/lib/api"
import { isRepeatClick } from "@/lib/utils"
import { buildPlanFromRoom, type DesignChoice } from "./api"
import { useOpenPhotoPlan } from "./use-open-photo-plan"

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
      {build.isPending ? <LoaderCircleIcon data-icon="inline-start" className="animate-spin motion-reduce:animate-none" /> : <BoxIcon data-icon="inline-start" />}
      {build.isPending ? "Reading the room…" : "Build in 3D"}
    </Button>
  )
}

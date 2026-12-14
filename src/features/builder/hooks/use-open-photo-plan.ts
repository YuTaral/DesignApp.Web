import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { addFloorRoom } from "@/features/floors/api"
import { errorMessage } from "@/lib/api"
import { MESSAGES, QUERY_KEYS, ROUTES } from "@/lib/constants"
import type { PhotoPlan } from "../types"

/**
 * What happens once a photo was read into a plan (an upload, a sample room, a room's own photo): the plan is cached,
 * what was left out is said, and the plan opens in the builder.
 * @param floorId - The floor the room goes on first, when it was started from one.
 * @returns Opens a photo's plan.
 */
export function useOpenPhotoPlan(floorId?: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return async (outcome: PhotoPlan) => {
    queryClient.setQueryData(QUERY_KEYS.plan(outcome.plan.id), outcome.plan)

    if (outcome.leftOut.length > 0) {
      toast.info(MESSAGES.photoPlanLeftOut(outcome.leftOut))
    }

    if (floorId) {
      try {
        await addFloorRoom(floorId, outcome.plan.id)
        await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.floors })
      } catch (error) {
        toast.error(MESSAGES.floorRoomNotAdded(errorMessage(error)))
      }
    }

    void navigate({ to: ROUTES.plan, params: { planId: outcome.plan.id } })
  }
}

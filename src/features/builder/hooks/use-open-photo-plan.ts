import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { MESSAGES, QUERY_KEYS, ROUTES } from "@/lib/constants"
import type { PhotoPlan } from "../types"

/**
 * What happens once a photo was read into a plan (an upload, a sample room, a room's own photo): the plan is cached,
 * what was left out is said, and the plan opens in the builder.
 * @returns Opens a photo's plan.
 */
export function useOpenPhotoPlan() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return (outcome: PhotoPlan) => {
    queryClient.setQueryData(QUERY_KEYS.plan(outcome.plan.id), outcome.plan)

    if (outcome.leftOut.length > 0) {
      toast.info(MESSAGES.photoPlanLeftOut(outcome.leftOut))
    }

    void navigate({ to: ROUTES.plan, params: { planId: outcome.plan.id } })
  }
}

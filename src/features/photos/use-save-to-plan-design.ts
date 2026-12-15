import { useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import type { Plan } from "@/features/builder/types"
import { saveRoomToPlanDesign } from "@/features/rooms/api"
import { errorMessage } from "@/lib/api"
import { MESSAGES, QUERY_KEYS } from "@/lib/constants"

/**
 * A guest's photos go into the plan's design once they sign in (a signed-in user's went there as they were made, so
 * this only runs again when that design was deleted or was full).
 * @param roomId - The room of the photos.
 * @param signedIn - Whether the user has an account.
 * @param planId - The room plan the photos were made from, if any.
 * @param plan - The plan, once loaded.
 * @param designLoading - Whether the design is still loading.
 * @param inDesign - Whether the room is already in the design.
 */
export function useSaveToPlanDesign(roomId: string, signedIn: boolean, planId: string | null | undefined, plan: Plan | undefined, designLoading: boolean, inDesign: boolean) {
  const queryClient = useQueryClient()
  const saving = useRef(false)

  useEffect(() => {
    if (!signedIn || !planId || !plan || designLoading || inDesign || saving.current) {
      return
    }

    saving.current = true
    saveRoomToPlanDesign(roomId)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plan(plan.id) })
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs })
        toast.success(MESSAGES.savedToPlanDesign)
      })
      .catch((error: unknown) => toast.error(errorMessage(error)))
  }, [signedIn, planId, plan, designLoading, inDesign, roomId, queryClient])
}


import { useQueryClient } from "@tanstack/react-query"
import { useBlocker } from "@tanstack/react-router"
import { toast } from "sonner"

import type { PlanSummary } from "@/features/floors/types"
import { errorMessage, getJson, sendJson } from "@/lib/api"
import { API, QUERY_KEYS, ROUTES } from "@/lib/constants"

/**
 * A built room is kept only once it has a photo: leaving its builder without one asks first, and then deletes it.
 * Signing in on the way, and its own photos, don't count as leaving. A room opened from its floor is already part of it,
 * so it is kept.
 * @param planId - The room in the builder.
 * @param kept - Whether the room is kept without a photo (it was opened from a floor it is on).
 * @returns Whether it is asking, and the two answers.
 */
export function useDiscardUnfinished(planId: string, kept = false) {
  const queryClient = useQueryClient()
  const blocker = useBlocker({
    withResolver: true,
    // A reload keeps the room: one left by closing the browser is cleared by the server later.
    enableBeforeUnload: false,
    shouldBlockFn: async ({ next }) => {
      const stays = next.pathname === `/build/${planId}` || next.routeId === ROUTES.photos || next.routeId === ROUTES.signIn || next.routeId === ROUTES.signUp

      if (stays || kept) {
        return false
      }

      try {
        const plans = await queryClient.fetchQuery({ queryKey: QUERY_KEYS.plans, queryFn: () => getJson<PlanSummary[]>(API.plans, undefined, "no-cache"), staleTime: 0 })

        return plans.some((plan) => plan.id === planId && plan.photos === 0)
      } catch {
        // Not knowing is no reason to delete it.
        return false
      }
    },
  })

  /** Deletes the room and goes on to where the user was going. */
  const discard = async () => {
    try {
      await sendJson("DELETE", API.plan(planId))
      queryClient.removeQueries({ queryKey: QUERY_KEYS.plan(planId) })
      await Promise.all([queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plans }), queryClient.invalidateQueries({ queryKey: QUERY_KEYS.floors })])
      blocker.proceed?.()
    } catch (error) {
      toast.error(errorMessage(error))
      blocker.reset?.()
    }
  }

  return { asking: blocker.status === "blocked", stay: () => blocker.reset?.(), discard }
}

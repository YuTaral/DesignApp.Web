import { useMutation, useQuery, useQueries, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { useAccount } from "@/features/account/api"
import type { PhotoTake, Room } from "@/features/rooms/types"
import { createPlan, savePlan } from "@/features/builder/api"
import type { NewPlan, Plan } from "@/features/builder/types"
import { errorMessage, getJson, retryUnlessMissing, sendJson } from "@/lib/api"
import { API, ITEM_SHAPE, MESSAGES, QUERY_KEYS, type FloorHome, type FloorLink } from "@/lib/constants"
import { connectRooms } from "./floor-doors"
import { placesOf } from "./floor-starter"
import type { Floor, FloorPlace, PlanSummary } from "./types"

/** Loads the floors of the account's designs, oldest first; nothing for a guest, who has none. */
export function useFloors() {
  const signedIn = useAccount().data?.signedIn === true

  return useQuery({
    queryKey: QUERY_KEYS.floors,
    queryFn: ({ signal }) => getJson<Floor[]>(API.floors, signal),
    enabled: signedIn,
  })
}

/**
 * Loads the built rooms on a floor.
 * @param ids - Their plans' ids.
 * @returns The plans loaded so far, and whether any is still loading.
 */
export function useFloorPlans(ids: string[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: QUERY_KEYS.plan(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => getJson<Plan>(API.plan(id), signal),
      retry: retryUnlessMissing,
    })),
    combine: (results) => ({
      plans: results.flatMap((result) => (result.data ? [result.data] : [])),
      loading: results.some((result) => result.isPending),
    }),
  })
}

/**
 * Loads the summaries of every built room, to add one to a floor.
 * @param enabled - Whether to load them.
 */
export function usePlanSummaries(enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.plans,
    queryFn: ({ signal }) => getJson<PlanSummary[]>(API.plans, signal, "no-cache"),
    enabled,
  })
}

/** Creates an empty floor of a design. */
export function useCreateFloor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (floor: { designId: string; name: string }) => sendJson<Floor>("POST", API.floors, floor),
    onSuccess: (floor) => {
      queryClient.setQueryData<Floor[]>(QUERY_KEYS.floors, (floors) => [...(floors ?? []), floor])
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
}

/**
 * Creates a floor with rooms already built on it: the floor, then each room (in the design, with the same style), then
 * their places. A room that fails to build is left out and reported; the floor keeps the others.
 */
export function useCreateStarterFloor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ designId, name, rooms, home, links, bare }: { designId: string; name: string; rooms: NewPlan[]; home: FloorHome; links: FloorLink; bare: boolean }) => {
      const floor = await sendJson<Floor>("POST", API.floors, { designId, name })
      const made: Plan[] = []
      // Where each room that was built is among the wanted ones, to keep the links right when one fails.
      const built: number[] = []
      let failure: unknown = null

      for (const [wanted, room] of rooms.entries()) {
        try {
          made.push(await createPlan(room))
          built.push(wanted)
        } catch (error) {
          failure = error
        }
      }

      if (made.length === 0) {
        if (failure) {
          toast.error(MESSAGES.floorRoomNotAdded(errorMessage(failure)))
        }

        return floor
      }

      const doors = links.doors.flatMap(([a, b]) => (built.includes(a) && built.includes(b) ? [[built.indexOf(a), built.indexOf(b)] as const] : []))
      const entry = Math.max(0, built.indexOf(links.entry))
      const places = placesOf(home, built)

      // Furnished rooms get doors where they meet, and windows only on outer walls.
      if (rooms[0].furnish) {
        const changed = connectRooms(made.map((plan, index) => ({ plan, place: { planId: plan.id, ...places[index] } })), doors, entry)

        await Promise.all([...changed].map(async ([index, items]) => {
          try {
            // "Doors and windows only" drops the furniture the layout made.
            made[index] = await savePlan({ ...made[index], items: bare ? items.filter((item) => item.shape === ITEM_SHAPE.Door || item.shape === ITEM_SHAPE.Window) : items })
          } catch {
            // The room keeps the door and windows it was made with.
          }
        }))
      }

      const saved = await sendJson<Floor>("PUT", API.floor(floor.id), { name, rooms: made.map((plan, index) => ({ planId: plan.id, ...places[index] })) })

      if (failure) {
        toast.error(MESSAGES.floorRoomNotAdded(errorMessage(failure)))
      }

      for (const plan of made) {
        queryClient.setQueryData(QUERY_KEYS.plan(plan.id), plan)
      }

      return saved
    },
    onSettled: () => Promise.all([queryClient.invalidateQueries({ queryKey: QUERY_KEYS.floors }), queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plans })]),
    onError: (error) => toast.error(errorMessage(error)),
  })
}

/**
 * Saves a floor's name and its rooms' places, showing them at once. Saves run one after another, so a later move never
 * loses to an earlier one.
 */
export function useSaveFloor() {
  const queryClient = useQueryClient()

  return useMutation({
    scope: { id: "floor-save" },
    mutationFn: ({ id, name, rooms }: { id: string; name: string; rooms: FloorPlace[] }) => {
      return sendJson<Floor>("PUT", API.floor(id), { name, rooms })
    },
    onMutate: ({ id, name, rooms }) => {
      queryClient.setQueryData<Floor[]>(QUERY_KEYS.floors, (floors) => floors?.map((f) => (f.id === id ? { ...f, name, rooms } : f)))
    },
    onError: (error) => {
      toast.error(MESSAGES.floorSaveFailed(errorMessage(error)))
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.floors })
    },
  })
}

/**
 * Puts a built room on a floor.
 * @param floorId - The floor.
 * @param planId - The room.
 * @returns The floor.
 */
export function addFloorRoom(floorId: string, planId: string): Promise<Floor> {
  return sendJson<Floor>("POST", API.floorRooms(floorId), { planId })
}

/** Puts a built room on a floor and reloads the floors. */
export function useAddFloorRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ floorId, planId }: { floorId: string; planId: string }) => addFloorRoom(floorId, planId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.floors }),
    onError: (error) => toast.error(errorMessage(error)),
  })
}

/** Deletes a floor; its rooms stay. */
export function useDeleteFloor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => sendJson<void>("DELETE", API.floor(id)),
    onSuccess: (_, id) => {
      queryClient.setQueryData<Floor[]>(QUERY_KEYS.floors, (floors) => floors?.filter((f) => f.id !== id))
      toast.success(MESSAGES.floorDeleted)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
}

/**
 * Every photo of a built room, those of its newest run first.
 * @param planId - The room's plan.
 * @returns `takes` once all are loaded, `chosen` (the newest run's photo), and whether loading or failed.
 */
export function usePlanPhotos(planId: string) {
  const rooms = useQuery({
    queryKey: [...QUERY_KEYS.plan(planId), "rooms"],
    queryFn: ({ signal }) => getJson<Room[]>(API.planRooms(planId), signal),
    refetchOnMount: "always",
  })
  const runs = useQueries({
    queries: (rooms.data ?? []).map((room) => ({
      queryKey: QUERY_KEYS.roomTakes(room.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => getJson<PhotoTake[]>(API.roomTakes(room.id), signal),
    })),
  })

  return {
    takes: runs.flatMap((run) => run.data ?? []),
    chosen: rooms.data?.[0]?.chosenTakeId ?? null,
    loading: rooms.isPending || runs.some((run) => run.isPending),
    failed: rooms.isError || runs.some((run) => run.isError),
  }
}

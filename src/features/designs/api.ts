import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { getJson, sendJson } from "@/lib/api"
import { API, QUERY_KEYS } from "@/lib/constants"

/** One room of a design (mirrors the API's DesignRoomResponse). */
export type DesignRoom = {
  roomId: string
  /** The room's photo, for a thumbnail. */
  photoUrl: string
  /** The built room it is a photo of; null for an uploaded photo. */
  planId?: string | null
}

/** A saved design: a name, a description and one or more rooms (mirrors the API's DesignResponse). */
export type Design = {
  id: string
  name: string
  /** Empty when there is none. */
  description: string
  /** ISO 8601. */
  createdAt: string
  /** When the design or one of its rooms last changed (ISO 8601). */
  updatedAt: string
  /** Whether everyone can see it in the gallery. */
  isPublic: boolean
  /** In the order they were added. */
  rooms: DesignRoom[]
}

/**
 * Loads the account's designs, newest first.
 * @param enabled - False while no account is signed in (the API would answer 401).
 */
export function useDesigns(enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.designs,
    queryFn: ({ signal }) => getJson<Design[]>(API.designs, signal),
    enabled,
  })
}

/**
 * Loads one design.
 * @param id - The design, or undefined for none (then nothing loads).
 */
export function useDesign(id: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.design(id ?? ""),
    queryFn: ({ signal }) => getJson<Design>(API.design(id ?? ""), signal),
    enabled: id !== undefined,
    retry: false,
  })
}

/** Keeps the cached list and the design itself up to date after a change. */
function useDesignChanged() {
  const queryClient = useQueryClient()

  return (design: Design) => {
    queryClient.setQueryData(QUERY_KEYS.design(design.id), design)
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs, exact: true })
    // A built room that loses its last photos leaves its design.
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plans, exact: true })
  }
}

/** Creates a design with no room yet, to add floors and rooms to. */
export function useCreateDesign() {
  const changed = useDesignChanged()

  return useMutation({
    mutationFn: (details: { name: string; description: string }) => sendJson<Design>("POST", API.designs, details),
    onSuccess: changed,
  })
}

/** Changes a design's name and description. */
export function useEditDesign() {
  const changed = useDesignChanged()

  return useMutation({
    mutationFn: ({ id, ...details }: { id: string; name: string; description: string }) => {
      return sendJson<Design>("PUT", API.design(id), details)
    },
    onSuccess: changed,
  })
}

/** Adds a room to a design. */
export function useAddDesignRoom() {
  const changed = useDesignChanged()

  return useMutation({
    mutationFn: ({ designId, roomId }: { designId: string; roomId: string }) => {
      return sendJson<Design>("POST", API.designRooms(designId), { roomId })
    },
    onSuccess: changed,
  })
}

/** Takes a room out of a design; the API deletes the room. */
export function useRemoveDesignRoom() {
  const changed = useDesignChanged()

  return useMutation({
    mutationFn: ({ designId, roomId }: { designId: string; roomId: string }) => {
      return sendJson<Design>("DELETE", API.designRoom(designId, roomId))
    },
    onSuccess: changed,
  })
}

/** Deletes a design with its rooms. */
export function useDeleteDesign() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => sendJson<void>("DELETE", API.design(id)),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: QUERY_KEYS.design(id) })
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs, exact: true })
      // Its floors went with it.
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.floors })
    },
  })
}

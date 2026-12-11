import { useMutation, useQuery } from "@tanstack/react-query"

import type { DesignChoice, PhotoPlan } from "@/features/builder/types"
import { getJson, sendJson } from "@/lib/api"
import { API, QUERY_KEYS, type AiMode } from "@/lib/constants"

/** One layout of a sample room: a photo of it (mirrors the API's LibraryLayoutResponse). */
export type LibraryLayout = {
  /** Its id inside the room, such as "2". */
  id: string
  /** Relative to the API base URL; pass it through apiUrl(). */
  photoUrl: string
  /** A small copy of the photo (640 px wide) for tiles and lists; relative, like photoUrl. */
  thumbnailUrl: string
  width: number
  height: number
}

/** One room of a sample house, with its layouts (mirrors the API's LibraryRoomResponse). */
export type LibraryRoom = {
  /** Its id inside the house, such as "kitchen". */
  id: string
  title: string
  /** One or more; the first is the one its tile shows. */
  layouts: LibraryLayout[]
}

/** A sample house: one style, a photo of every room (mirrors the API's LibraryDesignResponse). */
export type LibraryDesign = {
  /** Such as "minimalist". */
  id: string
  name: string
  style: string
  description: string
  /** Its first six rooms in two rows of three, for the list of houses; relative, like photoUrl. */
  coverUrl: string
  rooms: LibraryRoom[]
}

/**
 * The address with an optional `ai` query.
 * @param path - The API path.
 * @param ai - The AI that reads the photo, or undefined for the API's default.
 */
function withAi(path: string, ai: AiMode | undefined) {
  return ai ? `${path}?ai=${ai}` : path
}

/** Loads the sample houses. */
export function useLibrary() {
  return useQuery({
    queryKey: QUERY_KEYS.library,
    queryFn: ({ signal }) => getJson<LibraryDesign[]>(API.library, signal),
    staleTime: Infinity, // changes only with a new release
  })
}

/**
 * Reads one layout's photo into a room plan of the visitor, as for an uploaded photo: the photo becomes a room of theirs
 * and the plan is linked to it.
 */
export function useBuildPlanFromLibrary() {
  return useMutation({
    mutationFn: ({ designId, roomId, layoutId, ai, choice }: { designId: string; roomId: string; layoutId: string; ai?: AiMode; choice: DesignChoice }) => {
      return sendJson<PhotoPlan>("POST", withAi(API.libraryLayoutPlan(designId, roomId, layoutId), ai), choice)
    },
  })
}

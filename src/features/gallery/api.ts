import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Design } from "@/features/designs/api"
import type { Room } from "@/features/rooms/types"
import { getJson, sendJson } from "@/lib/api"
import { API, GALLERY, QUERY_KEYS, type GalleryKind, type GallerySort, type RoomType } from "@/lib/constants"

/** One public design or room in the gallery's list (mirrors the API's GalleryEntryResponse). */
export type GalleryEntry = {
  kind: GalleryKind
  id: string
  title: string
  /** A design's description; empty for a room. */
  description: string
  /** A room's type, when it has one. */
  roomType: RoomType | null
  /** A design's rooms, or a room's photos. */
  count: number
  /** Relative to the API base URL; pass it through apiUrl(). Null for a design with no room. */
  coverUrl: string | null
  /** When it was made public (ISO 8601). */
  publishedAt: string
}

/** One page of the gallery (mirrors the API's GalleryPageResponse). */
export type GalleryPage = {
  items: GalleryEntry[]
  /** How many entries match, over every page. */
  total: number
  page: number
  pageSize: number
  totalPages: number
}

/** What the visitor asked the gallery for; the address holds it, so Back and links keep it. */
export type GalleryFilters = {
  q?: string
  kind?: GalleryKind
  roomType?: RoomType
  sort?: GallerySort
  page?: number
}

/** One photo of a public room (mirrors the API's GalleryPhotoResponse). */
export type GalleryPhoto = {
  /** Relative to the API base URL. */
  url: string
  width: number
  height: number
  /** What was asked of the AI to make it; empty for the first photo. */
  note: string
}

/** A room whose photos anyone may see (mirrors the API's GalleryRoomResponse). */
export type GalleryRoom = {
  id: string
  title: string
  roomType: RoomType | null
  photos: GalleryPhoto[]
}

/** A public design with its rooms' photos (mirrors the API's GalleryDesignResponse). */
export type GalleryDesign = {
  id: string
  name: string
  description: string
  publishedAt: string
  rooms: GalleryRoom[]
}

/**
 * The query string for a gallery request: only what is set.
 * @param filters - The search, filters, order and page.
 */
export function galleryQuery(filters: GalleryFilters) {
  const params = new URLSearchParams()

  if (filters.q) {
    params.set("q", filters.q)
  }

  if (filters.kind) {
    params.set("kind", filters.kind)
  }

  if (filters.roomType) {
    params.set("roomType", filters.roomType)
  }

  if (filters.sort) {
    params.set("sort", filters.sort)
  }

  if (filters.page && filters.page > 1) {
    params.set("page", String(filters.page))
  }

  return params.toString()
}

/**
 * Loads one page of the gallery; the page before stays on screen while the next loads.
 * @param filters - The search, filters, order and page.
 */
export function useGallery(filters: GalleryFilters) {
  const query = galleryQuery(filters)

  return useQuery({
    queryKey: QUERY_KEYS.galleryList(query),
    queryFn: ({ signal }) => getJson<GalleryPage>(query ? `${API.gallery}?${query}` : API.gallery, signal),
    placeholderData: keepPreviousData,
    staleTime: GALLERY.staleMs,
  })
}

/**
 * Loads a public design.
 * @param id - The design.
 */
export function useGalleryDesign(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.galleryDesign(id),
    queryFn: ({ signal }) => getJson<GalleryDesign>(API.galleryDesign(id), signal),
    retry: false,
  })
}

/**
 * Loads a room anyone may see.
 * @param id - The room.
 */
export function useGalleryRoom(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.galleryRoom(id),
    queryFn: ({ signal }) => getJson<GalleryRoom>(API.galleryRoom(id), signal),
    retry: false,
  })
}

/** Makes a design public or private, and brings the lists up to date. */
export function useSetDesignPublic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isPublic }: { id: string; isPublic: boolean }) => sendJson<Design>("PUT", API.designPublic(id), { isPublic }),
    onSuccess: (design) => {
      queryClient.setQueryData(QUERY_KEYS.design(design.id), design)
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs, exact: true })
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.gallery })
    },
  })
}

/** Makes a room's photos public or private, and brings the lists up to date. */
export function useSetRoomPublic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isPublic }: { id: string; isPublic: boolean }) => sendJson<Room>("PUT", API.roomPublic(id), { isPublic }),
    onSuccess: (room) => {
      queryClient.setQueryData(QUERY_KEYS.room(room.id), room)
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.gallery })
    },
  })
}

import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query"

import type { Design } from "@/features/designs/api"
import type { Room } from "@/features/rooms/types"
import { getJson, sendJson } from "@/lib/api"
import { API, GALLERY, GALLERY_KIND, QUERY_KEYS, VOTE, type GalleryKind, type GallerySort, type PhotoStyle, type RoomType, type Vote } from "@/lib/constants"

/** What people think of a design or room (mirrors the API's GalleryVotesResponse). */
export type GalleryVotes = {
  likes: number
  dislikes: number
  /** The signed-in user's own vote; None for a guest or no vote. */
  mine: Vote
}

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
  votes: GalleryVotes
  /** Whether the signed-in user shared it; false for a guest. */
  own: boolean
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
  /** The style the AI was asked for; null when none was, or the photo is older than kept styles. */
  style: PhotoStyle | null
  /** The furniture colors the AI was asked for (upholstery, cabinetry, accents, details); null when none were. */
  palette: string[] | null
}

/** A room's size from its plan, in metres (mirrors the API's RoomSizeResponse). */
export type RoomSize = {
  width: number
  length: number
  /** The ceiling's height. */
  height: number
}

/** A room whose photos anyone may see (mirrors the API's GalleryRoomResponse). */
export type GalleryRoom = {
  id: string
  title: string
  roomType: RoomType | null
  photos: GalleryPhoto[]
  /** Set when the room is opened on its own; null for a room inside a design. */
  votes: GalleryVotes | null
  /** Null for a room made from an uploaded photo. */
  size: RoomSize | null
}

/** A public design with its rooms' photos (mirrors the API's GalleryDesignResponse). */
export type GalleryDesign = {
  id: string
  name: string
  description: string
  publishedAt: string
  rooms: GalleryRoom[]
  votes: GalleryVotes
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
 * @param enabled - False to load nothing.
 */
export function useGalleryRoom(id: string, enabled = true) {
  return useQuery({
    enabled,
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

/**
 * The votes after the user picks one: the same pick again takes their vote back, another pick replaces it.
 * @param votes - The votes now.
 * @param pick - The button the user pressed.
 */
export function votesAfter(votes: GalleryVotes, pick: Vote): GalleryVotes {
  const next = votes.mine === pick ? VOTE.None : pick

  return {
    likes: votes.likes - (votes.mine === VOTE.Like ? 1 : 0) + (next === VOTE.Like ? 1 : 0),
    dislikes: votes.dislikes - (votes.mine === VOTE.Dislike ? 1 : 0) + (next === VOTE.Dislike ? 1 : 0),
    mine: next,
  }
}

/**
 * Shows these votes on a design or room wherever the gallery has it cached: in the lists and on its page.
 * @param queryClient - The query cache.
 * @param kind - Whether it is a design or a room.
 * @param id - Its id.
 * @param votes - The votes to show.
 */
function showVotes(queryClient: QueryClient, kind: GalleryKind, id: string, votes: GalleryVotes) {
  queryClient.setQueriesData<GalleryPage>({ queryKey: [...QUERY_KEYS.gallery, "list"] }, (page) =>
    page && { ...page, items: page.items.map((entry) => (entry.kind === kind && entry.id === id ? { ...entry, votes } : entry)) }
  )

  if (kind === GALLERY_KIND.Design) {
    queryClient.setQueryData<GalleryDesign>(QUERY_KEYS.galleryDesign(id), (design) => design && { ...design, votes })
  } else {
    queryClient.setQueryData<GalleryRoom>(QUERY_KEYS.galleryRoom(id), (room) => room && { ...room, votes })
  }
}

/**
 * Likes or dislikes a design or room (the same pick again takes the vote back). The new numbers show at once and are
 * corrected with the server's; if it fails they go back.
 */
export function useVoteGallery() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ kind, id, pick, current }: { kind: GalleryKind; id: string; pick: Vote; current: GalleryVotes }) =>
      sendJson<GalleryVotes>("PUT", API.galleryVote(kind, id), { vote: votesAfter(current, pick).mine }),
    onMutate: ({ kind, id, pick, current }) => {
      showVotes(queryClient, kind, id, votesAfter(current, pick))
    },
    onSuccess: (votes, { kind, id }) => {
      showVotes(queryClient, kind, id, votes)
    },
    onError: (_error, { kind, id, current }) => {
      showVotes(queryClient, kind, id, current)
    },
  })
}

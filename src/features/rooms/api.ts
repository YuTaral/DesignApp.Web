import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { apiUrl, getJson, retryUnlessMissing, sendJson, toApiError } from "@/lib/api"
import type { PhotoTake, Room } from "./types"
import { type AiMode, API, HTTP_STATUS, MESSAGES, MIME, QUERY_KEYS, UPLOAD_FIELDS } from "@/lib/constants"

/** Which AI uploads use, and whether each upload may choose (mirrors AiAvailabilityResponse). */
export type AiAvailability = {
  /** The AI an upload gets when it doesn't choose. */
  default: AiMode
  /** Whether the fake/real switch is shown (Development only). */
  canChoose: boolean
  /** Whether the real AI's keys are set. */
  realAvailable: boolean
}

/** Loads which AI uploads can use; it doesn't change while the API runs. */
export function useAiAvailability() {
  return useQuery({
    queryKey: QUERY_KEYS.ai,
    queryFn: ({ signal }) => getJson<AiAvailability>(API.ai, signal),
    staleTime: Infinity,
  })
}

/**
 * Loads a room from the API and caches it. A 404 is not retried.
 * @param id - The room's id; nothing is loaded without one.
 */
export function useRoom(id: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.room(id ?? ""),
    queryFn: ({ signal }) => getJson<Room>(API.room(id ?? ""), signal),
    enabled: id !== undefined,
    // A missing room won't appear by asking again.
    retry: retryUnlessMissing,
  })
}

/** Options for {@link uploadRoom}. */
type UploadOptions = {
  /** Called with 0..1 as the photo uploads. */
  onProgress?: (fraction: number) => void
  /** Aborting it cancels the upload. */
  signal?: AbortSignal
  /** Which AI the room's later steps use (reading it into a plan); the API's default when missing. */
  ai?: AiMode
}

/**
 * Uploads a room photo and creates a room for it.
 * Uses XMLHttpRequest rather than fetch, because fetch can't report upload progress.
 * @param file - The photo to upload.
 * @param options - Progress callback and cancel signal.
 * @returns The new room.
 * @throws ApiError when the API refuses the photo or can't be reached; an `AbortError` when cancelled.
 */
export function uploadRoom(file: File, { onProgress, signal, ai }: UploadOptions = {}): Promise<Room> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    const form = new FormData()

    request.open("POST", apiUrl(API.rooms))
    request.responseType = "json"
    request.setRequestHeader("Accept", MIME.json)

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(event.loaded / event.total)
      }
    }
    request.onload = () => {
      if (request.status === HTTP_STATUS.created) {
        resolve(request.response as Room)
      } else {
        reject(toApiError(request.status, request.response))
      }
    }
    request.onerror = () => reject(toApiError(HTTP_STATUS.network, undefined))
    request.onabort = () => reject(new DOMException(MESSAGES.uploadCancelled, "AbortError"))
    signal?.addEventListener("abort", () => request.abort(), { once: true })
    form.append(UPLOAD_FIELDS.photo, file)

    if (ai) {
      form.append(UPLOAD_FIELDS.ai, ai)
    }

    request.send(form)
  })
}

/**
 * A room's photos to choose from (a room builder run's photos and their AI changes), oldest first.
 * @param roomId - The room.
 * @param enabled - Whether to load them (false for a room that has none to show).
 */
export function useRoomTakes(roomId: string, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.roomTakes(roomId),
    queryFn: ({ signal }) => getJson<PhotoTake[]>(API.roomTakes(roomId), signal),
    enabled,
  })
}

/**
 * Has the room's AI make a new version of one of its photos with a change in the user's words; the new photo is added
 * to the room's photos.
 * @param roomId - The room.
 */
export function useChangeTake(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: QUERY_KEYS.roomTakeChange(roomId),
    mutationFn: ({ takeId, instructions }: { takeId: string; instructions: string }) => {
      return sendJson<PhotoTake>("POST", API.roomTakeChange(roomId, takeId), { instructions })
    },
    onSuccess: (take) => {
      queryClient.setQueryData<PhotoTake[]>(QUERY_KEYS.roomTakes(roomId), (takes) => [...(takes ?? []), take])
    },
  })
}

/**
 * Writes or changes the description of one of a room's photos; the gallery shows it under the photo.
 * @param roomId - The room.
 */
export function useDescribeTake(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ takeId, note }: { takeId: string; note: string }) => sendJson<PhotoTake>("PUT", API.roomTakeNote(roomId, takeId), { note }),
    onSuccess: (take) => {
      queryClient.setQueryData<PhotoTake[]>(QUERY_KEYS.roomTakes(roomId), (takes) => takes?.map((t) => (t.id === take.id ? take : t)))
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.gallery })
    },
  })
}

/**
 * Deletes one of a room's photos; when it was the room's photo, the next one becomes it. Keeps the room, its photos and
 * the designs (whose cover may change) up to date.
 * @param roomId - The room.
 */
export function useDeleteTake(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (takeId: string) => sendJson<Room>("DELETE", API.roomTake(roomId, takeId)),
    onSuccess: (room, takeId) => {
      queryClient.setQueryData(QUERY_KEYS.room(roomId), room)
      queryClient.setQueryData<PhotoTake[]>(QUERY_KEYS.roomTakes(roomId), (takes) => takes?.filter((t) => t.id !== takeId))
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs })
    },
  })
}

/**
 * Saves a view of a room's 360° photo as one of its photos (cut from the same picture, without AI), adding it to the
 * room's photos.
 * @param roomId - The room.
 */
export function useSavePanoramaView(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (view: PanoramaView) => {
      return sendJson<PhotoTake>("POST", API.roomPanoramaViews(roomId), view)
    },
    onSuccess: (take) => {
      queryClient.setQueryData<PhotoTake[]>(QUERY_KEYS.roomTakes(roomId), (takes) => [...(takes ?? []), take])
    },
  })
}

/** Which way a view of a 360° photo looks, in degrees (mirrors the API's PanoramaViewRequest): right and up are positive. */
export type PanoramaView = { yaw: number; pitch: number; fov: number }

/**
 * Makes one of a room's photos the room's photo, the one its designs and lists show.
 * @param roomId - The room.
 * @param takeId - The photo.
 * @returns The room.
 */
export function chooseRoomTake(roomId: string, takeId: string): Promise<Room> {
  return sendJson<Room>("POST", API.roomTakeChoice(roomId, takeId))
}

/**
 * Puts a room of a room plan's photos into the plan's own design (made when it has none). Needs an account.
 * @param roomId - The room.
 * @returns The design's id.
 */
export function saveRoomToPlanDesign(roomId: string): Promise<{ designId: string }> {
  return sendJson<{ designId: string }>("POST", API.roomPlanDesign(roomId))
}

import type { AiMode } from "@/lib/constants"

// Mirrors RoomResponse in DesignApp.Api (src/DesignApp.Api/Rooms/RoomResponse.cs).
// The full contract is in the API docs at /scalar.

/** A room photo of the user's: uploaded, from the library, or made by the room builder. */
export type Room = {
  /** The room's id. */
  id: string
  /** Photo width in pixels. */
  width: number
  /** Photo height in pixels. */
  height: number
  /** Relative to the API base URL; pass it through apiUrl(). */
  photoUrl: string
  /** Upload time, ISO 8601. */
  createdAt: string
  /** Which AI the room's later steps use (reading it into a plan, changing its photos). */
  aiMode: AiMode
  /** The built-in library layout its photo came from, such as "minimalist/kitchen/2"; null for an uploaded photo. */
  libraryRoom: string | null
  /** The room plan whose photos it holds; null for an upload or a library room. */
  planId: string | null
  /** Which of its photos to choose from is its photo; null when it has none. */
  chosenTakeId: string | null
  /** Named in its photo address, new each time a photo is chosen; null when it has none. */
  photoSetId: string | null
  /** Its 360° photo (API PanoramaResponse), whose views can be saved as its photos; null when it has none. */
  panorama: RoomPanorama | null
  /** Whether everyone can see its photos in the gallery. */
  isPublic: boolean
}

/**
 * A room's 360° photo: where it is (relative, like photoUrl), its size (twice as wide as it is tall), and which way its
 * views start, in degrees from its middle (right is positive).
 */
export type RoomPanorama = { url: string; width: number; height: number; startYaw: number }

/** One of a room's photos to choose from (API PhotoTakeResponse): a Generate photo, or an AI change of one. */
export type PhotoTake = {
  id: string
  photoUrl: string
  width: number
  height: number
  /** Its view's name, or the change asked for. */
  note: string
  /** The photo it was changed from, if any. */
  changedFrom: string | null
  createdAt: string
}

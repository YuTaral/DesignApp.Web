import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { API, QUERY_KEYS, type AiMode, type PhotoLook, type PhotoStyle, type RoomType } from "@/lib/constants"
import type { Room } from "@/features/rooms/types"
import { getJson, retryUnlessMissing, sendForm, sendJson } from "@/lib/api"
import type { CatalogObject, DesignChoice, ItemBox, NewPlan, OutlinePoint, PhotoPlan, Plan, PlanShot, PlanSummary } from "./types"

/**
 * Loads the rooms the user builds, the most recently saved first.
 * @param enabled - Whether to load them (only for an account).
 */
export function usePlans(enabled: boolean) {
  return useQuery({ queryKey: QUERY_KEYS.plans, queryFn: ({ signal }) => getJson<PlanSummary[]>(API.plans, signal), enabled })
}

/** Fetch a measured layout for rendering only. Never put this snapshot in the editable plan cache. */
export function automaticGuide(id: string, colors: readonly string[]): Promise<Plan> {
  const query = new URLSearchParams({ guidePalette: colors.join(",") })

  return getJson<Plan>(`${API.plan(id)}?${query}`, undefined, "no-store")
}

/** Deletes a room the user builds; its photos' rooms stay, without its 3D view. */
export function useDeletePlan() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => sendJson<void>("DELETE", API.plan(id)),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: QUERY_KEYS.plan(id), exact: true })
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plans, exact: true })
      // Its photos' rooms no longer show its 3D view.
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.rooms })
    },
  })
}

/**
 * Loads a built room.
 * @param id - The plan's id; nothing is loaded without one.
 */
export function usePlan(id: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.plan(id ?? ""),
    queryFn: ({ signal }) => getJson<Plan>(API.plan(id ?? ""), signal),
    enabled: id !== undefined,
    // A deleted room won't appear by asking again.
    retry: retryUnlessMissing,
  })
}

/**
 * How the common objects of a room type are loaded: they never change while the app runs.
 * @param roomType - The room type.
 */
export function catalogQuery(roomType: RoomType) {
  return {
    queryKey: QUERY_KEYS.catalog(roomType),
    // Always from the server: a copy the browser kept from an older release would miss newer objects.
    queryFn: ({ signal }: { signal: AbortSignal }) => getJson<CatalogObject[]>(API.builderCatalog(roomType), signal, "no-cache"),
    staleTime: Infinity,
  }
}

/**
 * Loads the common objects of a room type.
 * @param roomType - The room type.
 */
export function useCatalog(roomType: RoomType) {
  return useQuery(catalogQuery(roomType))
}

/**
 * Starts a room to build.
 * @param plan - Its type, walls and colors.
 * @param ai - The AI its descriptions and photos use, when the user chose one.
 * @returns The new plan.
 */
export function createPlan(plan: NewPlan, ai?: string): Promise<Plan> {
  return sendJson<Plan>("POST", ai ? `${API.plans}?ai=${encodeURIComponent(ai)}` : API.plans, plan)
}

/**
 * Reads an uploaded room's photo into a new plan, with the room's AI.
 * @param roomId - The room.
 * @param choice - The design its photos go into, or a new one; none when empty.
 * @returns The plan and what was left out.
 */
export function buildPlanFromRoom(roomId: string, choice: DesignChoice = {}): Promise<PhotoPlan> {
  return sendJson<PhotoPlan>("POST", API.roomPlan(roomId), choice)
}

/**
 * Makes one 360° photo of the built room from one spot, as a new room whose photo is the view straight ahead; more views
 * of it are saved later without AI.
 * @param planId - The plan.
 * @param guide - The room's 360° 3D view as a PNG (`renderPanorama`).
 * @param masks - Which object or surface each pixel of it shows (`renderPanorama`), by which the API brings the photo's
 *   colors back to the room as planned, as for a photo.
 * @param boxes - Where each object is in it.
 * @param spot - Where the camera stands, in cm on the plan.
 * @param startYaw - Which way its views start, in degrees from its middle (`panoramaStartYaw`).
 * @param style - The photo's interior style.
 * @param instructions - The user's own extra instructions for the AI (may be empty).
 * @param run - The photo's look; the room of the plan the new room replaces in its design (Edit in 3D), missing to add
 *   a room; or a run's room to go into instead, with where each object is in its first photo, from which the AI copies
 *   them (a Realistic run's 360° view, made after its views).
 * @param masks - Which object or surface each pixel of it shows (`renderPanorama`), by which the API brings the photo's
 *   colors back to the room as planned; missing to keep them as the AI made them.
 * @returns The room.
 */
export function generatePanorama(
  planId: string,
  guide: Blob,
  boxes: ItemBox[],
  spot: OutlinePoint,
  startYaw: number,
  style: PhotoStyle,
  instructions: string,
  run: { look: PhotoLook; replaces?: string; roomId?: string; referenceBoxes?: ItemBox[]; ai?: AiMode; palette?: readonly string[] },
  masks?: Blob
): Promise<Room> {
  const form = new FormData()

  form.append("guide", guide, "panorama.png")
  form.append("boxes", JSON.stringify(boxes))
  form.append("spotX", String(Math.round(spot.x)))
  form.append("spotY", String(Math.round(spot.y)))
  form.append("startYaw", String(startYaw))
  form.append("style", style)
  form.append("look", run.look)
  if (run.palette) {
    form.append("palette", run.palette.join(","))
  }

  if (run.ai) {
    form.append("ai", run.ai)
  }

  if (masks) {
    form.append("masks", masks, "masks.png")
  }

  if (instructions.trim()) {
    form.append("instructions", instructions.trim())
  }

  if (run.replaces) {
    form.append("replaces", run.replaces)
  }

  if (run.roomId) {
    form.append("roomId", run.roomId)
  }

  if (run.referenceBoxes) {
    form.append("referenceBoxes", JSON.stringify(run.referenceBoxes))
  }

  return sendForm<Room>(API.planPanorama(planId), form)
}

/**
 * Saves a built room as the user left it.
 * @param plan - The plan.
 * @returns The saved plan.
 */
export function savePlan(plan: Plan): Promise<Plan> {
  const { name, width, length, height, wallColor, floorColor, floorType, view, corner, items, outline, finish, cameraSpot } = plan
  const body = { name, width, length, height, wallColor, floorColor, floorType, view, corner, items, outline, finish, cameraSpot }

  return sendJson<Plan>("PUT", API.plan(plan.id), body)
}

/**
 * Turns a description into an object to place (the AI; Claude Haiku when real).
 * @param planId - The plan it is for.
 * @param description - The user's words.
 * @returns The object with its usual size and color.
 */
export function describeObject(planId: string, description: string): Promise<CatalogObject> {
  return sendJson<CatalogObject>("POST", API.planDescribe(planId), { description })
}

/**
 * Makes a realistic photo of the built room from its 3D view. A Generate run's first photo makes a room; the others
 * go into it (`photos.roomId`), to choose from.
 * @param planId - The plan.
 * @param guide - The room's 3D view as a PNG.
 * @param style - The photo's interior style.
 * @param instructions - The user's own extra instructions for the AI (may be empty).
 * @param seed - Makes the photo repeatable (the same view, prompt and seed give the same photo), to compare changes
 *   fairly; missing for a new random photo.
 * @param boxes - Where each object is in the 3D view (`objectBoxes`), which the image model keeps them in; missing for none.
 * @param shot - The view the guide was drawn from, when it isn't the plan's own (the plan keeps its own); missing for
 *   the plan's own view.
 * @param photos - The room of the run's earlier photos (missing for its first), what this photo is (its view's name),
 *   for the run's first, the room of the plan its new room replaces (missing to add a room), and for the others, where
 *   each object is in the run's first photo, from which the AI copies them (the same objects and decorations in every view);
 *   and the run's look (Exact when missing).
 * @param masks - Which object or surface each pixel of the 3D view shows (`renderMaskPng`), by which the API brings the
 *   photo's colors back to the room as planned; missing to keep them as the AI made them.
 * @returns The room of the run's photos.
 */
export function generateRoom(
  planId: string,
  guide: Blob,
  style: PhotoStyle,
  instructions: string,
  seed?: number,
  boxes?: ItemBox[],
  shot?: PlanShot,
  photos?: { roomId?: string; referenceShot?: PlanShot; note?: string; replaces?: string; referenceBoxes?: ItemBox[]; look?: PhotoLook; productReferences?: boolean; ai?: AiMode; palette?: readonly string[] },
  masks?: Blob
): Promise<Room> {
  const form = new FormData()

  // A run's later photos go into the room its first one made, to choose from.
  if (photos?.roomId) {
    form.append("roomId", photos.roomId)
  }

  if (photos?.palette) {
    form.append("palette", photos.palette.join(","))
  }

  if (photos?.note) {
    form.append("note", photos.note)
  }

  if (photos?.replaces) {
    form.append("replaces", photos.replaces)
  }

  if (photos?.referenceBoxes) {
    form.append("referenceBoxes", JSON.stringify(photos.referenceBoxes))
  }

  if (photos?.look) {
    form.append("look", photos.look)
  }

  if (photos?.productReferences) {
    form.append("productReferences", "true")
  }

  if (photos?.ai) {
    form.append("ai", photos.ai)
  }

  // A later automatic view needs the source camera to distinguish turns between similar empty walls.
  if (photos?.referenceShot) {
    form.append("referenceView", String(photos.referenceShot.view))
    form.append("referenceCorner", photos.referenceShot.corner)
  }

  if (shot) {
    form.append("view", String(shot.view))
    form.append("corner", shot.corner)
  }

  if (seed !== undefined) {
    form.append("seed", String(seed))
  }

  if (boxes) {
    form.append("boxes", JSON.stringify(boxes))
  }

  form.append("guide", guide, "guide.png")
  form.append("style", style)

  if (masks) {
    form.append("masks", masks, "masks.png")
  }

  if (instructions.trim()) {
    form.append("instructions", instructions.trim())
  }

  return sendForm<Room>(API.planGenerate(planId), form)
}

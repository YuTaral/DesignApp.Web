import { type AiMode, PHOTO_LOOK, type PhotoLook, type PhotoStyle } from "@/lib/constants"
import { generatePanorama, generateRoom } from "../api"
import type { Plan, PlanShot, RunPhoto } from "../types"
import { panoramaSpot, panoramaStartYaw } from "../scene/panorama-spot"
import { objectBoxes, renderGuide, renderMaskPng, renderPanorama } from "../scene/scene-3d"

/**
 * Makes the 360° view for Generate photo: saves the plan, draws the room's 360° 3D view from its clearest spot, and has
 * the AI make one photo of it, as a new room, or into a run's room (a Realistic run's, made after its views), copying
 * every object from the view of its first photo. A Realistic one is drawn as a flat layout sketch; either way the
 * photo's colors are brought back to the room as planned by the masks, so every view of a run shows the same colors.
 * @param plan - The room.
 * @param flush - Saves the plan now.
 * @param ai - The AI to make it with; missing for the room's own.
 * @param replaces - The room the new room replaces in its design; missing to add a room.
 * @returns The function that makes the 360° photo.
 */
export function usePanoramaMaker(plan: Plan, flush: () => Promise<void>, ai?: AiMode, replaces?: string) {
  return async (style: PhotoStyle, instructions: string, look: PhotoLook, into?: { roomId: string; reference: PlanShot }) => {
    const spot = panoramaSpot(plan)
    const startYaw = panoramaStartYaw(plan, spot)
    const realistic = look === PHOTO_LOOK.Realistic
    const run = {
      look,
      replaces: into ? undefined : replaces,
      roomId: into?.roomId,
      referenceBoxes: into && objectBoxes({ ...plan, ...into.reference }),
      ai,
    }

    await flush()
    const { guide, masks, boxes } = await renderPanorama(plan, spot, realistic)

    return generatePanorama(plan.id, guide, boxes, spot, startYaw, style, instructions, run, masks)
  }
}

/**
 * Makes one photo for Generate photo: saves the plan, draws the 3D view of the chosen view and its object masks, and has
 * the AI make a photo of it in the chosen style, as a new room, its colors brought back to the plan's by the masks; a
 * run's later photos send where each object is in its first photo, for the AI to copy them from it. The plan keeps its
 * own view. A Realistic photo's 3D view is drawn as a flat layout sketch.
 * @param plan - The room.
 * @param flush - Saves the plan now.
 * @param ai - The AI to make it with; missing for the room's own.
 * @param replaces - The room a run's new room replaces in its design; missing to add a room.
 * @returns The function that makes a photo of one view.
 */
export function usePhotoMaker(plan: Plan, flush: () => Promise<void>, ai?: AiMode, replaces?: string) {
  return async (shot: PlanShot, style: PhotoStyle, instructions: string, photos: RunPhoto) => {
    const seen = { ...plan, ...shot }
    const realistic = photos.look === PHOTO_LOOK.Realistic
    // Only a run's first photo makes the room, which replaces the old one.
    const run = {
      roomId: photos.roomId,
      note: photos.note,
      replaces: photos.roomId ? undefined : replaces,
      referenceBoxes: photos.reference && objectBoxes({ ...plan, ...photos.reference }),
      look: photos.look,
      ai,
    }

    await flush()
    const guide = await renderGuide(seen, realistic)
    const masks = await renderMaskPng(seen)

    // Each object's box in the view keeps the image model to the plan's layout (it kept sizes and places better so).
    return generateRoom(plan.id, guide, style, instructions, photos.seed, objectBoxes(seen), shot, run, masks)
  }
}

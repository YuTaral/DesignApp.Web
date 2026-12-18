import { BUILDER, type AiMode, PHOTO_LOOK, PHOTO_STYLE, type PhotoLook, type PhotoStyle } from "@/lib/constants"
import { paletteGuide, type PhotoColors } from "../photo/photo-palettes"
import { automaticGuide, generatePanorama, generateRoom } from "../api"
import type { Plan, PlanShot, RunPhoto } from "../types"
import { panoramaSpot, panoramaStartYaw } from "../scene/panorama-spot"
import { objectBoxes, renderMaskPng } from "../scene/masks-3d"
import { renderGuide, renderPanorama, renderPanoramaFaces } from "../scene/renders-3d"

/** Resolve after flushing dimensions. Only automatic views receive temporary furniture. */
async function photoScene(plan: Plan, look: PhotoLook, palette?: PhotoColors) {
  if (look === PHOTO_LOOK.Automatic && palette) {
    return automaticGuide(plan.id, palette)
  }

  return paletteGuide(plan, look === PHOTO_LOOK.Render ? undefined : palette)
}

/**
 * Makes the 360° view for Generate photo: saves the plan, draws the room's 360° 3D view from its clearest spot, and has
 * the AI make one photo of it, as a new room, or into a run's room (a Realistic run's, made after its views), copying
 * every object from the view of its first photo. A Realistic one is drawn as a flat layout sketch; either way the
 * photo's colors are brought back to the room as planned by the masks, so every view of a run shows the same colors.
 * @param plan - The room.
 * @param flush - Saves the plan now.
 * @param ai - The AI to make it with; missing for the room's own.
 * @returns The function that makes the 360° photo.
 */
export function usePanoramaMaker(plan: Plan, flush: () => Promise<void>, ai?: AiMode) {
  return async (style: PhotoStyle, instructions: string, look: PhotoLook, into?: { roomId: string; reference: PlanShot }, palette?: PhotoColors) => {
    const automatic = look === PHOTO_LOOK.Automatic
    const realistic = look === PHOTO_LOOK.Realistic
    const direct = look === PHOTO_LOOK.Render
    const run = {
      look,
      roomId: into?.roomId,
      referenceBoxes: !direct && !automatic && into ? objectBoxes({ ...plan, ...into.reference }) : undefined,
      palette: direct ? undefined : palette,
      ai: direct ? undefined : ai,
    }

    await flush()
    // Pick a clear camera position after placement, so a temporary island or bed cannot surround the lens.
    const scene = await photoScene(plan, look, palette)
    const spot = panoramaSpot(scene)
    const startYaw = panoramaStartYaw(scene, spot)
    const { guide, masks, boxes } = await renderPanorama(scene, spot, realistic || automatic, !direct && !automatic)
    // An Automatic one is made as four ordinary photos, joined by the API.
    const faces = automatic ? await renderPanoramaFaces(scene, spot) : undefined

    return generatePanorama(plan.id, guide, boxes, spot, startYaw, direct ? PHOTO_STYLE.AsBuilt : style, direct ? "" : instructions, run, masks, faces)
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
 * @returns The function that makes a photo of one view.
 */
export function usePhotoMaker(plan: Plan, flush: () => Promise<void>, ai?: AiMode) {
  return async (shot: PlanShot, style: PhotoStyle, instructions: string, photos: RunPhoto, palette?: PhotoColors) => {
    const realistic = photos.look === PHOTO_LOOK.Realistic
    const direct = photos.look === PHOTO_LOOK.Render
    const automatic = photos.look === PHOTO_LOOK.Automatic
    const run = {
      roomId: photos.roomId,
      referenceShot: automatic && photos.roomId ? photos.reference : undefined,
      note: photos.note,
      referenceBoxes: !direct && !automatic && photos.reference ? objectBoxes({ ...plan, ...photos.reference }) : undefined,
      look: photos.look,
      palette: direct ? undefined : palette,
      ai: direct ? undefined : ai,
    }

    await flush()
    const seen = { ...await photoScene(plan, photos.look, palette), ...shot }
    const guide = await renderGuide(seen, realistic, direct, direct || automatic)

    if (direct) {
      return generateRoom(plan.id, guide, PHOTO_STYLE.AsBuilt, "", undefined, undefined, shot, run)
    }

    // These indexes address the temporary guide, which the API rebuilds from the same plan and palette.
    if (automatic) {
      return generateRoom(plan.id, guide, style, instructions, photos.seed, objectBoxes(seen, item => BUILDER.islandWord.test(item.label)), shot, run)
    }

    const masks = await renderMaskPng(seen)

    // Each object's box in the view keeps the image model to the plan's layout (it kept sizes and places better so).
    return generateRoom(plan.id, guide, style, instructions, photos.seed, objectBoxes(seen), shot, run, masks)
  }
}

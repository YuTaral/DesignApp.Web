import { BUILDER } from "@/lib/constants"

/** Optical framing before the camera backs up, and the clear opening in the wall behind it, in metres. */
type RoomProjection = {
  stand: number
  slope: number
  aspect: number
  opening: { distance: number; halfWidth: number; below: number; above: number }
}

/**
 * Reduces foreground magnification in level, straight-on views while preserving far-wall framing.
 * Like the API's PlanCamera, it limits the move so the full picture fits through the wall opening.
 * @param framing - The initial projection and wall opening measured from the camera's axis.
 */
export function middleProjection({ stand, slope, aspect, opening }: RoomProjection) {
  if (opening.halfWidth <= 0) {
    return { stand, slope }
  }

  const { lensShift, middlePullback, openingFit } = BUILDER.scene
  const clear = Math.min(opening.halfWidth, opening.below * aspect / (1 + lensShift), opening.above * aspect / (1 - lensShift))
  const share = Math.min(1, openingFit * clear / (stand * slope))
  const distance = Math.min(stand * (1 + middlePullback), opening.distance / (1 - share))

  return { stand: distance, slope: slope * stand / distance }
}

/**
 * Fits a narrower corner lens through the omitted rear wall. The outside ray on the camera side runs
 * parallel to the adjacent wall, so the adjacent wall and its fixtures can still be rendered.
 * @param framing - The initial projection and the clear opening at the wall behind the camera.
 * @param turn - The signed turn from the wall normal in radians.
 */
export function cornerProjection({ stand, slope, aspect, opening }: RoomProjection, turn: number) {
  if (opening.halfWidth <= 0) {
    return { stand, slope, turn }
  }

  const { cornerPullback, fittedCornerTurn, inset, lensShift, openingFit } = BUILDER.scene
  const angle = fittedCornerTurn * Math.PI / 180
  const fittedSlope = Math.tan(angle)
  const vertical = Math.min(opening.below * aspect / (1 + lensShift), opening.above * aspect / (1 - lensShift))
  const throughOpening = (2 * opening.halfWidth - inset) / Math.tan(2 * angle)
  const underCeiling = vertical * Math.cos(2 * angle) / (fittedSlope * Math.cos(angle))
  const setback = Math.min(stand * cornerPullback, openingFit * Math.min(throughOpening, underCeiling))

  return { stand: opening.distance + setback, slope: fittedSlope, turn: Math.sign(turn) * angle }
}

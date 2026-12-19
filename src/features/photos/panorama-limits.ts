import { PANORAMA } from "@/lib/constants"

/**
 * The furthest the 360° viewer may tilt up or down with a lens: straight up and down, where every point of the photo's
 * seam meets, stay out of view by the seam's margin (the API's PanoramaView.MaxTilt).
 * @param fov - The lens across the view's height, in degrees.
 * @returns The tilt, in degrees.
 */
export function maxTilt(fov: number) {
  return Math.min(PANORAMA.maxPitch, PANORAMA.straightUp - fov / 2 - PANORAMA.seamMargin)
}

/** Preserve the slider endpoints and wrap a drag or keyboard turn across the rear seam. */
export function wrapYaw(degrees: number) {
  return degrees >= -180 && degrees <= 180 ? degrees : ((degrees + 180) % 360 + 360) % 360 - 180
}

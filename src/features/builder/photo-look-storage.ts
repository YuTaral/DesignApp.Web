import { PHOTO_LOOK, STORAGE_KEYS, type PhotoLook } from "@/lib/constants"

/** The look the user last picked, or Exact layout when none was (or storage can't be read). */
export function rememberedLook(): PhotoLook {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.photoLook)

    return stored === PHOTO_LOOK.Realistic ? PHOTO_LOOK.Realistic : PHOTO_LOOK.Exact
  } catch {
    return PHOTO_LOOK.Exact
  }
}

/**
 * Keeps the look picked for the next time (nothing when storage can't be written).
 * @param look - The look.
 */
export function rememberLook(look: PhotoLook) {
  try {
    localStorage.setItem(STORAGE_KEYS.photoLook, look)
  } catch {
    // Without storage the next opening starts from Exact layout again.
  }
}

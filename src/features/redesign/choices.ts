import { PHOTO_STYLE_NAMES, type PhotoStyle, type RoomType } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"

/** What the user has picked for the next redesign. */
export type RedesignChoices = {
  roomType: RoomType | null
  style: PhotoStyle | null
  /** The palette's name, from `PHOTO_PALETTES`. */
  palette: string | null
  words: string
}

/** Nothing picked yet. */
export const NO_CHOICES: RedesignChoices = { roomType: null, style: null, palette: null, words: "" }

/**
 * How a new photo is described among the room's photos: the style, the palette and the words asked for.
 * @param choices - What was asked for.
 */
export function noteOf(choices: RedesignChoices) {
  return [
    choices.style && PHOTO_STYLE_NAMES[choices.style].name,
    choices.palette && t(`palette.${choices.palette}` as MessageKey),
    choices.words.trim(),
  ].filter(Boolean).join(" · ")
}

import { presetOf, type PhotoColors, type PhotoPreset } from "@/features/builder/photo/photo-palettes"
import { PHOTO_STYLE_NAMES, type PhotoStyle, type RoomType } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"

/** What the user has picked for the next redesign. */
export type RedesignChoices = {
  roomType: RoomType | null
  style: PhotoStyle | null
  /** The palette picked from `PHOTO_PALETTES`, with the user's own colors if they changed them. */
  palette: PhotoPreset | null
  words: string
}

/** What the Redesign page starts with, from the address: a library photo's room type, style and colors. */
export type RedesignPrefill = {
  roomType?: RoomType
  style?: PhotoStyle
  /** Four comma-separated colors (upholstery, cabinetry, accents, details). */
  colors?: string
}

/** Nothing picked yet. */
export const NO_CHOICES: RedesignChoices = { roomType: null, style: null, palette: null, words: "" }

/**
 * The choices a redesign starts with: what the address brought, else nothing.
 * @param prefill - The room type, style and colors from the address.
 */
export function choicesFrom(prefill: RedesignPrefill): RedesignChoices {
  const colors = prefill.colors?.split(",")
  const palette = colors?.length === 4 ? presetOf(colors as unknown as PhotoColors).preset : null

  return { ...NO_CHOICES, roomType: prefill.roomType ?? null, style: prefill.style ?? null, palette }
}

/**
 * How a new photo is described among the room's photos: the style, the palette and the words asked for.
 * @param choices - What was asked for.
 */
export function noteOf(choices: RedesignChoices) {
  const palette = choices.palette && presetOf(choices.palette.colors)

  return [
    choices.style && PHOTO_STYLE_NAMES[choices.style].name,
    palette && (palette.named ? t(`palette.${palette.preset.name}` as MessageKey) : t("gallery.customPalette")),
    choices.words.trim(),
  ].filter(Boolean).join(" · ")
}

import { PHOTO_PALETTES } from "@/features/builder/photo/photo-palettes"
import { PHOTO_STYLE, PHOTO_STYLE_NAMES } from "@/lib/constants"
import { getLanguage, t, type MessageKey } from "@/lib/i18n"
import type { GalleryPhoto, RoomSize } from "./api"

/**
 * The named palette with the same four colors (in any order, since the user may swap which one leads), if any.
 * @param colors - The photo's colors.
 */
function paletteName(colors: readonly string[]) {
  const key = (list: readonly string[]) => list.map((color) => color.toUpperCase()).sort().join()
  const preset = PHOTO_PALETTES.find((palette) => key(palette.colors) === key(colors))

  return preset ? t(`palette.${preset.name}` as MessageKey) : t("gallery.customPalette")
}

/**
 * What a library photo was made with: its style, its furniture colors and the room's size, each shown only when known
 * (older photos kept no style or colors, "as built" is no style, and a room made from an uploaded photo has no size).
 * @param props.photo - The photo.
 * @param props.size - The room's size, if known.
 */
export function PhotoDetails({ photo, size }: { photo: GalleryPhoto; size: RoomSize | null }) {
  const style = photo.style === PHOTO_STYLE.AsBuilt ? null : photo.style

  if (!style && !photo.palette && !size) {
    return null
  }

  const metres = new Intl.NumberFormat(getLanguage(), { maximumFractionDigits: 2 })

  return (
    <dl className="mt-2 flex flex-wrap items-center gap-1.5 px-1 text-xs text-muted-foreground" data-gallery-photo-details>
      {style && (
        <div className="rounded-full border px-2 py-0.5">
          <dt className="sr-only">{t("gallery.style")}</dt>
          <dd className="font-medium text-foreground">{PHOTO_STYLE_NAMES[style].name}</dd>
        </div>
      )}
      {photo.palette && (
        <div className="flex items-center gap-1.5 rounded-full border py-0.5 pr-2 pl-1">
          <dt className="sr-only">{t("gallery.palette")}</dt>
          <span aria-hidden className="flex -space-x-1">
            {photo.palette.map((color, i) => (
              <span key={i} className="size-3.5 rounded-full border border-background" style={{ backgroundColor: color }} />
            ))}
          </span>
          <dd>{paletteName(photo.palette)}</dd>
        </div>
      )}
      {size && (
        <div className="rounded-full border px-2 py-0.5">
          <dt className="sr-only">{t("gallery.size")}</dt>
          <dd title={t("gallery.sizeLong", { width: metres.format(size.width), length: metres.format(size.length), height: metres.format(size.height) })}>
            {t("gallery.sizeShort", { width: metres.format(size.width), length: metres.format(size.length), height: metres.format(size.height) })}
          </dd>
        </div>
      )}
    </dl>
  )
}

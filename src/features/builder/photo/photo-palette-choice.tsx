import { cn } from "cn"
import { PhotoColorsEditor } from "./photo-colors-editor"
import { PHOTO_PALETTES, type PhotoPreset } from "./photo-palettes"
import { t, type MessageKey } from "@/lib/i18n"

/** Keep the source preset selected while the user changes its color order or finishes. */
export function PhotoPaletteChoice({ value, onPick }: {
  value: PhotoPreset
  onPick: (preset: PhotoPreset) => void
}) {
  const source = PHOTO_PALETTES.find(preset => preset.name === value.name)!

  return (
    <>
      <div role="radiogroup" aria-label={t("builder.colorPalette")} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PHOTO_PALETTES.map(preset => (
          <button key={preset.name} type="button" role="radio" aria-checked={source === preset} data-photo-palette={preset.name}
            onClick={() => onPick(preset)}
            className={cn("flex flex-col justify-center gap-2 rounded-xl border p-2 text-left text-xs font-medium focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-3 sm:text-sm",
              source === preset ? "border-primary bg-accent text-accent-foreground ring-1 ring-primary" : "hover:bg-muted")}>
            <span className="grid h-6 w-full grid-cols-[6fr_3fr_1fr_0.6fr] overflow-hidden rounded-md" aria-hidden>
              {preset.colors.map(color => <span key={color} style={{ backgroundColor: color }} />)}
            </span>
            {t(`palette.${preset.name}` as MessageKey)}
          </button>
        ))}
      </div>
      <PhotoColorsEditor value={value} onPick={onPick} />
    </>
  )
}

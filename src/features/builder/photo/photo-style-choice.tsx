import { cn } from "cn"

import { PHOTO_STYLE, PHOTO_STYLE_NAMES, type PhotoStyle } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** Automatic rooms require a concrete style. */
export function PhotoStyleChoice({ value, onPick }: {
  value: PhotoStyle
  onPick: (style: PhotoStyle) => void
}) {
  const styles = Object.values(PHOTO_STYLE).filter(style => style !== PHOTO_STYLE.AsBuilt)

  return (
    <div role="radiogroup" aria-label={t("builder.style")} className="grid grid-cols-1 gap-2 pt-2 min-[400px]:grid-cols-2 sm:grid-cols-3">
      {styles.map((style) => (
        <button
          key={style}
          type="button"
          role="radio"
          aria-checked={value === style}
          data-photo-style={style}
          onClick={() => onPick(style)}
          className={cn(
            "rounded-xl border p-3 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
            value === style && "border-primary bg-accent text-accent-foreground ring-1 ring-primary hover:bg-accent"
          )}
        >
          <span className="block text-sm font-medium">{PHOTO_STYLE_NAMES[style].name}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{PHOTO_STYLE_NAMES[style].looks}</span>
        </button>
      ))}
    </div>
  )
}

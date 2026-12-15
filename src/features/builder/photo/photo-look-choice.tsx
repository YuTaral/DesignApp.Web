import { cn } from "cn"

import { PHOTO_LOOK, PHOTO_LOOK_NAMES, type PhotoLook } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * Chooses the direct 3D render or one of the two AI photo looks.
 * @param props.automatic - Only offer modes that can apply the chosen style and palette.
 * @param props.value - The look picked.
 * @param props.onPick - Picks a look.
 */
export function PhotoLookChoice({ value, onPick, automatic }: { automatic: boolean; value: PhotoLook; onPick: (look: PhotoLook) => void }) {
  return (
    <div role="radiogroup" aria-label={t("builder.look")} className={cn("grid grid-cols-1 gap-2", automatic ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
      {Object.values(PHOTO_LOOK).filter(look => !automatic || look !== PHOTO_LOOK.Render).map((look) => (
        <button
          key={look}
          type="button"
          role="radio"
          aria-checked={value === look}
          data-photo-look={look}
          onClick={() => onPick(look)}
          className={cn(
            "rounded-xl border p-3 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
            value === look && "border-primary bg-accent text-accent-foreground ring-1 ring-primary hover:bg-accent"
          )}
        >
          <span className="block text-sm font-medium">{PHOTO_LOOK_NAMES[look].name}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{PHOTO_LOOK_NAMES[look].gives}</span>
        </button>
      ))}
    </div>
  )
}

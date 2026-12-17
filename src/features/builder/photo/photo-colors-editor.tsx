import { cn } from "cn"

import { PHOTO_PALETTES, promoteColor, type PhotoColors, type PhotoPreset } from "./photo-palettes"
import { t } from "@/lib/i18n"

const roles = ["builder.rolePrimary", "builder.roleSecondary", "builder.roleAccent", "builder.roleDetail"] as const

/**
 * The four furniture colors of a picked palette, each one changeable and any of them made the leading one, with Reset
 * back to the palette as named.
 * @param props.value - The palette picked, with the user's colors.
 * @param props.onPick - Changes its colors.
 * @param props.narrow - Keeps two colors to a row at every width, for a narrow column.
 */
export function PhotoColorsEditor({ value, onPick, narrow }: { value: PhotoPreset; onPick: (preset: PhotoPreset) => void; narrow?: boolean }) {
  // Colors from no named palette have nothing to reset to.
  const source = PHOTO_PALETTES.find((preset) => preset.name === value.name)
  const changed = source !== undefined && value.colors.join() !== source.colors.join()
  const update = (colors: PhotoColors) => onPick({ ...value, colors })

  function editColor(index: number, color: string) {
    const next: [...PhotoColors] = [...value.colors]

    next[index] = color.toUpperCase()
    update(next)
  }

  return (
    <div className="space-y-2 rounded-xl border p-3" data-photo-colors>
      <div className="flex items-center justify-between text-sm font-medium">
        <span>{t("builder.furnitureColors")}</span>
        <button type="button" disabled={!changed} className="text-primary disabled:text-muted-foreground"
          onClick={() => source && onPick(source)}>{t("builder.reset")}</button>
      </div>
      <p className="text-xs text-muted-foreground">{t("builder.tapAColorTo")}</p>
      <div className={cn("grid grid-cols-2 gap-2", !narrow && "sm:grid-cols-4")}>
        {roles.map((role, index) => (
          <div key={role} className="space-y-1">
            <label className="block text-xs font-medium">
              {t(role)}
              <span className="relative mt-1 block h-10 overflow-hidden rounded-md border focus-within:ring-2 focus-within:ring-ring"
                style={{ backgroundColor: value.colors[index] }}>
                <input type="color" aria-label={t("builder.roleColor", { role: t(role) })} value={value.colors[index]}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                  onChange={(event) => editColor(index, event.target.value)} />
              </span>
            </label>
            {index === 0
              ? <span className="block py-2 text-center text-xs text-muted-foreground">{t("builder.dominant")}</span>
              : <button type="button" aria-label={t("builder.makePrimary", { role: t(role).toLowerCase() })}
                  className="w-full rounded-md bg-muted py-2 text-xs font-medium hover:bg-accent"
                  onClick={() => update(promoteColor(value.colors, index))}>⇄ {t("builder.rolePrimary")}</button>}
          </div>
        ))}
      </div>
    </div>
  )
}

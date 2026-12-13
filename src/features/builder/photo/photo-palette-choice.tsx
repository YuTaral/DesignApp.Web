import { cn } from "cn"
import { PHOTO_PALETTES, promoteColor, type PhotoColors, type PhotoPreset } from "./photo-palettes"

const roles = ["Primary", "Secondary", "Accent", "Detail"]

/** Keep the source preset selected while the user changes its color order or finishes. */
export function PhotoPaletteChoice({ value, onPick }: {
  value: PhotoPreset
  onPick: (preset: PhotoPreset) => void
}) {
  const source = PHOTO_PALETTES.find(preset => preset.name === value.name)!
  const update = (colors: PhotoColors) => onPick({ ...value, colors })

  function editColor(index: number, color: string) {
    const next: [...PhotoColors] = [...value.colors]
    next[index] = color.toUpperCase()
    update(next)
  }

  return (
    <>
      <div role="radiogroup" aria-label="Color palette" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PHOTO_PALETTES.map(preset => (
          <button key={preset.name} type="button" role="radio" aria-checked={source === preset} data-photo-palette={preset.name}
            onClick={() => onPick(preset)}
            className={cn("flex flex-col justify-center gap-2 rounded-xl border p-2 text-left text-xs font-medium focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-3 sm:text-sm",
              source === preset ? "border-primary bg-accent text-accent-foreground ring-1 ring-primary" : "hover:bg-muted")}>
            <span className="grid h-6 w-full grid-cols-[6fr_3fr_1fr_0.6fr] overflow-hidden rounded-md" aria-hidden>
              {preset.colors.map(color => <span key={color} style={{ backgroundColor: color }} />)}
            </span>
            {preset.name}
          </button>
        ))}
      </div>
      <div className="space-y-2 rounded-xl border p-3">
        <div className="flex items-center justify-between text-sm font-medium">
          <span>Furniture colors</span>
          <button type="button" disabled={value === source} className="text-primary disabled:text-muted-foreground"
            onClick={() => onPick(source)}>Reset</button>
        </div>
        <p className="text-xs text-muted-foreground">Tap a color to edit it. Use the arrows to swap it with Primary.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {roles.map((role, index) => (
            <div key={role} className="space-y-1">
              <label className="block text-xs font-medium">
                {role}
                <span className="relative mt-1 block h-10 overflow-hidden rounded-md border focus-within:ring-2 focus-within:ring-ring"
                  style={{ backgroundColor: value.colors[index] }}>
                  <input type="color" aria-label={role + " color"} value={value.colors[index]}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                    onChange={event => editColor(index, event.target.value)} />
                </span>
              </label>
              {index === 0
                ? <span className="block py-2 text-center text-xs text-muted-foreground">Dominant</span>
                : <button type="button" aria-label={"Make " + role.toLowerCase() + " primary"}
                    className="w-full rounded-md bg-muted py-2 text-xs font-medium hover:bg-accent"
                    onClick={() => update(promoteColor(value.colors, index))}>⇄ Primary</button>}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

import { FLOOR_TYPE, TILE_PATTERN, TILE_PATTERN_NAMES, type TilePattern } from "@/lib/constants"
import type { Plan } from "./api"
import { useBuilderStore } from "./builder-store"
import { floorTileUrl } from "./floor-texture"
import { productSelectClass } from "./object-style"

/** Chooses an independent tile shape or uses the room default, with a swatch from the scene's tile painter. */
export function TileShapeChoice({ label, value, fallback, color, onPick }: {
  label: string
  value?: TilePattern | null
  fallback: TilePattern
  color: string
  onPick: (pattern: TilePattern | null) => void
}) {
  const pattern = value ?? fallback
  const swatch = floorTileUrl(FLOOR_TYPE.Tiles, color, 128, pattern)

  return (
    <label className="grid min-w-0 gap-2 text-sm font-medium">
      {label}
      <select aria-label={label} className={productSelectClass} value={value ?? ""}
        onChange={(event) => onPick((event.target.value || null) as TilePattern | null)}>
        <option value="">Room default · {TILE_PATTERN_NAMES[fallback].name}</option>
        {Object.entries(TILE_PATTERN_NAMES).map(([pattern, option]) => (
          <option key={pattern} value={pattern}>{pattern === TILE_PATTERN.Grid ? "Square grid" : option.name}</option>
        ))}
      </select>
      <span className="h-14 rounded-md border bg-[length:128px_128px]" aria-hidden data-tile-shape-swatch={pattern}
        style={{ backgroundImage: `url(${swatch})` }} />
    </label>
  )
}

/** Updates the pattern shared by the tiled floor and tiled floor areas. */
export function FloorTileShapeChoice({ plan, color }: { plan: Plan; color: string }) {
  const setRoom = useBuilderStore((state) => state.setRoom)
  const fittings = plan.finish.fittings

  return (
    <TileShapeChoice label="Floor tile shape" value={fittings.floorTiles} fallback={fittings.tiles} color={color} onPick={(floorTiles) => {
      setRoom({ finish: { ...plan.finish, fittings: { ...fittings, floorTiles } } })
    }} />
  )
}

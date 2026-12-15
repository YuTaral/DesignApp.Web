import { NativeSelect } from "@/components/ui/native-select"
import { FLOOR_TYPE, TILE_PATTERN, TILE_PATTERN_NAMES, type TilePattern } from "@/lib/constants"
import type { Plan } from "../types"
import { useBuilderStore } from "../room/builder-store"
import { backsplashAspect } from "../room/tile-pattern"
import { floorTileUrl } from "../scene/floor-texture"
import { t } from "@/lib/i18n"

/**
 * Chooses an independent tile shape or uses the room default, with a swatch from the scene's tile painter. Without
 * `roomDefault` (a room not made yet) there is no default to offer: the fallback is shown as chosen.
 */
export function TileShapeChoice({ label, value, fallback, color, onPick, backsplash = false, roomDefault = true }: {
  label: string
  value?: TilePattern | null
  fallback: TilePattern
  color: string
  onPick: (pattern: TilePattern | null) => void
  backsplash?: boolean
  roomDefault?: boolean
}) {
  const pattern = value ?? fallback
  const swatch = floorTileUrl(FLOOR_TYPE.Tiles, color, backsplash ? 512 : 128, pattern, backsplash)
  const width = backsplash ? 256 : 128
  const height = backsplash ? width * backsplashAspect(pattern) : width

  return (
    <label className="grid min-w-0 gap-2 text-sm font-medium">
      {label}
      <NativeSelect aria-label={label} value={value ?? (roomDefault ? "" : fallback)}
        onChange={(event) => onPick((event.target.value || null) as TilePattern | null)}>
        {roomDefault && <option value="">{t("builder.roomDefault", { name: TILE_PATTERN_NAMES[fallback].name })}</option>}
        {Object.entries(TILE_PATTERN_NAMES).map(([pattern, option]) => (
          <option key={pattern} value={pattern}>{pattern === TILE_PATTERN.Grid ? t("builder.squareGrid") : option.name}</option>
        ))}
      </NativeSelect>
      <span className={backsplash ? "h-24 rounded-md border bg-center" : "h-14 rounded-md border"} aria-hidden data-tile-shape-swatch={pattern}
        style={{ backgroundSize: `${width}px ${height}px`, backgroundImage: `url(${swatch})` }} />
    </label>
  )
}

/** Updates the pattern shared by tiled walls and tiled wall areas. */
export function WallTileShapeChoice({ plan, color }: { plan: Plan; color: string }) {
  const setRoom = useBuilderStore((state) => state.setRoom)
  const fittings = plan.finish.fittings

  return (
    <TileShapeChoice label={t("builder.wallTileShape")} value={fittings.wallTiles} fallback={fittings.tiles} color={color} onPick={(wallTiles) => {
      setRoom({ finish: { ...plan.finish, fittings: { ...fittings, wallTiles } } })
    }} />
  )
}

/** Updates the pattern shared by the tiled floor and tiled floor areas. */
export function FloorTileShapeChoice({ plan, color }: { plan: Plan; color: string }) {
  const setRoom = useBuilderStore((state) => state.setRoom)
  const fittings = plan.finish.fittings

  return (
    <TileShapeChoice label={t("builder.floorTileShape")} value={fittings.floorTiles} fallback={fittings.tiles} color={color} onPick={(floorTiles) => {
      setRoom({ finish: { ...plan.finish, fittings: { ...fittings, floorTiles } } })
    }} />
  )
}

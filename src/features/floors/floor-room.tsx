import type { PointerEvent as ReactPointerEvent } from "react"
import { cn } from "cn"

import { isWallItem } from "@/features/builder/room/builder-store"
import { wallBand, walls } from "@/features/builder/room/room-outline"
import { isCeilingLight } from "@/features/builder/room/lights"
import { floorTilePattern } from "@/features/builder/room/tile-pattern"
import { floorTileUrl } from "@/features/builder/scene/floor-texture"
import type { PlanItem, Plan } from "@/features/builder/types"
import { Opening, PlanObject } from "@/features/builder/views/plan-objects"
import { FLOOR_TILE_CM, FLOOR_TYPE, ITEM_SHAPE, ROOM_TYPE_NAMES } from "@/lib/constants"
import { boxOf, roomTransform } from "./floor-geometry"
import type { FloorPlace } from "./types"
import { t } from "@/lib/i18n"

/** Nothing on the floor plan of several rooms is edited object by object. */
const ignore = () => undefined

/**
 * One room on the floor plan: its floor, walls, doors, windows and furniture, turned and placed, with its name over it.
 * @param props.plan - The room.
 * @param props.place - Where it is.
 * @param props.chosen - Whether it is selected.
 * @param props.overlaps - Whether it overlaps another room (outlined in red).
 * @param props.dimmed - Whether another room is selected, so this one fades back and blurs.
 * @param props.blur - The id of the SVG blur filter a dimmed room gets.
 * @param props.text - The label size, in centimetres.
 * @param props.onDown - A pointer went down on it.
 */
export function FloorRoom({
  plan,
  place,
  chosen,
  overlaps,
  dimmed = false,
  blur,
  text,
  onDown,
}: {
  plan: Plan
  place: FloorPlace
  chosen: boolean
  overlaps: boolean
  /** Whether another room is selected, so this one fades back. */
  dimmed?: boolean
  blur?: string
  text: number
  onDown: (event: ReactPointerEvent) => void
}) {
  const box = boxOf(plan, place)
  const name = plan.name || ROOM_TYPE_NAMES[plan.roomType]
  const tiles = floorTilePattern(plan.finish.fittings)
  const tiled = plan.floorType === FLOOR_TYPE.Tiles
  const pattern = `floor-tiles-${plan.id}`
  const floor = plan.outline.map((p) => `${p.x},${p.y}`).join(" ")
  const items = plan.items.map((item, index) => ({ item, index }))
  // Areas and rugs lie under the furniture.
  const under = (item: PlanItem) => (item.shape === ITEM_SHAPE.FloorZone ? 2 : item.shape === ITEM_SHAPE.Rug ? 1 : 0)
  // Ceiling lights are left out: seen from above they only get in the way of the furniture.
  const furniture = items.filter(({ item }) => !isWallItem(item) && !isCeilingLight(item.shape)).sort((a, b) => under(b.item) - under(a.item))
  const openings = items.filter(({ item }) => item.shape === ITEM_SHAPE.Door || item.shape === ITEM_SHAPE.Window)

  return (
    <g className={cn("cursor-move motion-safe:transition-opacity motion-safe:duration-200", dimmed && "opacity-60")} filter={dimmed && blur ? `url(#${blur})` : undefined} data-floor-room={plan.id} data-chosen={chosen || undefined} data-overlaps={overlaps || undefined} onPointerDown={onDown}>
      {tiled && (
        <defs>
          <pattern id={pattern} width={FLOOR_TILE_CM} height={FLOOR_TILE_CM} patternUnits="userSpaceOnUse">
            <image href={floorTileUrl(plan.floorType, plan.floorColor, undefined, tiles)} width={FLOOR_TILE_CM} height={FLOOR_TILE_CM} preserveAspectRatio="none" />
          </pattern>
        </defs>
      )}
      <g transform={roomTransform(plan, place)}>
        {walls(plan).map((wall) => (
          <polygon key={wall.index} points={wallBand(plan, wall)} fill={plan.wallColor} strokeWidth={1.5} className="stroke-black/35" />
        ))}
        <polygon
          points={floor}
          fill={tiled ? `url(#${pattern})` : plan.floorColor}
          strokeWidth={overlaps ? 8 : 0}
          className="stroke-destructive"
        />
        <g className="pointer-events-none">
          {furniture.map(({ item, index }) => (
            <PlanObject key={index} item={item} index={index} chosen={false} clashing={false} text={text} tiles={tiles} scope={plan.id} labelled={false} onStart={ignore} />
          ))}
          {openings.map(({ item, index }) => (
            <Opening key={index} plan={plan} item={item as PlanItem & { wall: number }} index={index} chosen={false} clashing={false} onSelect={ignore} />
          ))}
        </g>
      </g>
      <g className="pointer-events-none fill-foreground" textAnchor="middle" style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: text / 5, strokeOpacity: 0.85 }}>
        <text x={box.x + box.width / 2} y={box.y + box.height / 2} fontSize={text} fontWeight="600">
          {name}
        </text>
        <text x={box.x + box.width / 2} y={box.y + box.height / 2 + text * 1.2} fontSize={text * 0.8}>
          {plan.width} × {plan.length} {t("unit.m")}
        </text>
      </g>
    </g>
  )
}

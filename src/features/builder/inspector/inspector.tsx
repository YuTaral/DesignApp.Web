import { useState } from "react"
import { PlusIcon, RotateCwIcon, SquareIcon, Trash2Icon } from "lucide-react"

import { EditorSteps } from "@/components/editor-steps"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { BUILDER, FLOOR_TYPE, FLOOR_TYPE_NAMES, ITEM_SHAPE, ROOM_TYPE_NAMES, WALL_FINISH, type FloorType, type WallFinish } from "@/lib/constants"
import type { Plan } from "../types"
import { ChoiceChips } from "./choice-chips"
import { ColorChoice, NumberField } from "./fields"
import { FINISH_CHIPS } from "../room/finish-chips"
import { FinishFields } from "./finish-fields"
import { FittingsFields } from "./fittings-fields"
import { isFitted } from "../room/fittings"
import { PanelSection } from "./panel-section"
import { ProductSummary } from "./product-summary"
import { isZoneShape, useBuilderStore } from "../room/builder-store"
import { wallLength, wallName } from "../room/room-outline"
import { FloorChoice, FloorColorChoice, FloorMaterialChoice } from "./floor-choice"
import { naturalColor } from "../room/materials"
import { WallChoice } from "./wall-choice"
import { FloorTileShapeChoice, WallTileShapeChoice } from "./tile-shape-choice"
import { floorTilePattern } from "../room/tile-pattern"
import { t } from "@/lib/i18n"

/** What is in view beside the right column: the plan, the plan while its shape is edited, a wall, the ceiling, or the 3D view. */
export type InspectorFocus = "plan" | "shape" | "wall" | "ceiling" | "3d"

/**
 * Which of the room's settings each view shows while nothing is selected: only those about what is in it. The plan has
 * the floor and the light, a wall the walls' finishes, the ceiling its color and light, the room's shape only its size,
 * and the 3D view, which shows it all, everything but the ceiling (only in its own tab). The plan and the 3D view
 * choose the photo's view under the picture.
 */
const ROOM_SECTIONS: Record<InspectorFocus, { name: boolean; walls: boolean; ceiling: boolean; floor: boolean; light: boolean }> = {
  plan: { name: true, walls: false, ceiling: false, floor: true, light: true },
  shape: { name: false, walls: false, ceiling: false, floor: false, light: false },
  wall: { name: false, walls: true, ceiling: false, floor: false, light: false },
  ceiling: { name: false, walls: false, ceiling: true, floor: false, light: true },
  "3d": { name: true, walls: true, ceiling: false, floor: true, light: true },
}

/** The right column summarizes the selected product or shows the room and surface controls. */
export function Inspector({
  plan,
  focus,
  shownWall,
  onShowWall,
  onPlan,
}: {
  plan: Plan
  focus: InspectorFocus
  shownWall: number | null
  onShowWall: (wall: number) => void
  onPlan: () => void
}) {
  const selected = useBuilderStore((state) => state.selected)
  const item = plan.items[selected]

  if (!item) {
    return <RoomInspector plan={plan} focus={focus} shownWall={shownWall} onShowWall={onShowWall} onPlan={onPlan} />
  }

  return isZoneShape(item.shape) ? <ZoneInspector key={selected} plan={plan} index={selected} /> : <ProductSummary plan={plan} index={selected} />
}

/** Keeps the direct plan controls for editable floor and wall surfaces. */
function ZoneInspector({ plan, index }: { plan: Plan; index: number }) {
  const [step, setStep] = useState(0)
  const { update, remove, rotate, addZone } = useBuilderStore()
  const item = plan.items[index]
  const wall = item.wall
  const length = wall == null ? BUILDER.item.max : Math.round(wallLength(plan, wall))
  const ceiling = Math.round(plan.height * 100)
  const finish = (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="item-label">{t("builder.name")}</Label>
        <Input id="item-label" value={item.label} maxLength={BUILDER.labelLength} onChange={(event) => update(index, { label: event.target.value })} />
      </div>
      <ZoneLook plan={plan} index={index} />
    </>
  )
  const placement = (
    <>
      {wall != null && (
        <PanelSection name="settings-place" title={t("builder.place")} summary={wallName(plan, wall)} defaultOpen>
          <WallChoice plan={plan} value={wall} label={t("builder.wall")} onPick={(next) => update(index, { wall: next, x: Math.min(item.x, wallLength(plan, next) - item.width / 2) })} />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label={t("builder.fromLeftCorner")} value={Math.round(item.x - item.width / 2)} min={0} max={Math.max(0, length - item.width)}
              onCommit={(left) => update(index, { x: left + item.width / 2 })} />
            <NumberField label={t("builder.aboveTheFloor")} value={item.elevation} min={0} max={Math.max(0, ceiling - item.height)}
              onCommit={(elevation) => update(index, { elevation })} />
          </div>
          <p className="text-xs text-muted-foreground">{t("builder.inCmFromThe")}</p>
        </PanelSection>
      )}
      <PanelSection name="settings-size" title={t("builder.size")} summary={Math.round(item.width) + " × " + Math.round(wall == null ? item.depth : item.height) + " cm"} defaultOpen>
        <div className="grid grid-cols-2 gap-2">
          <NumberField label={t("builder.width")} value={item.width} min={BUILDER.item.min} max={length} onCommit={(width) => update(index, { width })} />
          {wall == null
            ? <NumberField label={t("builder.depth")} value={item.depth} min={BUILDER.item.min} max={BUILDER.item.max} onCommit={(depth) => update(index, { depth })} />
            : <NumberField label={t("builder.height")} value={item.height} min={BUILDER.item.min} max={ceiling} onCommit={(height) => update(index, { height })} />}
        </div>
      </PanelSection>
    </>
  )

  return (
    <div className="space-y-5" data-inspector-item={index} data-inspector-opening={wall != null ? "" : undefined}>
      <EditorSteps label={t("builder.areaSettings")} active={step} onStep={setStep} steps={[
        { title: t("builder.finish"), body: finish },
        { title: wall == null ? t("builder.size") : t("builder.sizeAndPlace"), body: placement },
      ]} />
      <div className="grid grid-cols-2 gap-2">
        {wall == null ? (
          <Button variant="outline" onClick={() => rotate(index)}>
            <RotateCwIcon data-icon="inline-start" />
            {t("builder.turn", { degrees: item.rotation })}
          </Button>
        ) : (
          <Button variant="outline" onClick={() => addZone("wall", wall)} data-add-wall-zone>
            <PlusIcon data-icon="inline-start" />
            {t("builder.addAWallArea")}
          </Button>
        )}
        <Button variant="outline" onClick={() => remove(index)}>
          <Trash2Icon data-icon="inline-start" />
          {t("builder.delete")}
        </Button>
      </div>
    </div>
  )
}

/**
 * An area's material and color: a floor material with the floor's colors for an area of the floor, a wall finish with
 * the walls' colors for an area of a wall.
 * @param props.plan - The room.
 * @param props.index - The area's position in the plan's objects.
 */
function ZoneLook({ plan, index }: { plan: Plan; index: number }) {
  const update = useBuilderStore((state) => state.update)
  const item = plan.items[index]

  if (item.shape === ITEM_SHAPE.FloorZone) {
    return (
      <div className="space-y-2" data-zone-look="floor">
        <p className="text-sm font-medium">{t("builder.material")}</p>
        <FloorChoice value={item.material as FloorType} color={item.color} onPick={(material) => update(index, { material })} />
        {item.material === FLOOR_TYPE.Tiles && <FloorTileShapeChoice plan={plan} color={item.color} />}
        <FloorColorChoice type={item.material as FloorType} value={item.color} tiles={floorTilePattern(plan.finish.fittings)}
          onPick={(color) => update(index, { color })} />
      </div>
    )
  }

  return (
    <div className="space-y-3" data-zone-look="wall">
      <ChoiceChips label={t("builder.finish")} chips={FINISH_CHIPS} value={item.material as WallFinish} onPick={(material) => update(index, { material })} attribute="zone-finish" />
      {item.material === WALL_FINISH.Tiles && <WallTileShapeChoice plan={plan} color={item.color} />}
      <ColorChoice label={t("builder.color")} value={item.color} colors={BUILDER.wallColors} onPick={(color) => update(index, { color })} />
    </div>
  )
}

/**
 * The room's settings, shown while no object is selected: those about what is in view.
 * @param props.plan - The room.
 * @param props.focus - What is in view beside it.
 * @param props.shownWall - The wall shown in the Wall tab; null elsewhere.
 * @param props.onShowWall - Shows another wall in the Wall tab.
 * @param props.onPlan - Opens the plan.
 */
function RoomInspector({
  plan,
  focus,
  shownWall,
  onShowWall,
  onPlan,
}: {
  plan: Plan
  focus: InspectorFocus
  shownWall: number | null
  onShowWall: (wall: number) => void
  onPlan: () => void
}) {
  const setRoom = useBuilderStore((state) => state.setRoom)
  const resetShape = useBuilderStore((state) => state.resetShape)
  const addZone = useBuilderStore((state) => state.addZone)
  const shows = ROOM_SECTIONS[focus]
  const surfaceView = focus === "wall" || focus === "ceiling"
  const finishes = (shows.walls || shows.ceiling || shows.light) && (
    <FinishFields key={focus} plan={plan} walls={shows.walls} ceiling={shows.ceiling} light={shows.light} shownWall={shownWall} onShowWall={onShowWall} />
  )

  return (
    <div className="space-y-5" data-inspector-room={focus}>
      {surfaceView && finishes}
      <PanelSection name="settings-room" title={t("builder.room")} summary={t("builder.roomSummary", { width: plan.width, length: plan.length, height: Math.round(plan.height * 100) / 100 })} defaultOpen>
        {shows.name && (
          <div className="space-y-1.5">
            <Label htmlFor="room-name">{t("builder.roomNameLabel", { type: ROOM_TYPE_NAMES[plan.roomType] })}</Label>
            <Input id="room-name" value={plan.name} placeholder={t("builder.suchAsOurLiving")} onChange={(event) => setRoom({ name: event.target.value })} />
          </div>
        )}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("builder.wallsM")}</legend>
          <div className="grid grid-cols-3 gap-2">
            <NumberField label={t("builder.width")} step={0.1} value={plan.width} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(width) => setRoom({ width })} />
            <NumberField label={t("builder.length")} step={0.1} value={plan.length} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(length) => setRoom({ length })} />
            <NumberField label={t("builder.height")} step={0.1} value={plan.height} min={BUILDER.ceiling.min} max={BUILDER.ceiling.max} onCommit={(height) => setRoom({ height })} />
          </div>
          {plan.outline.length > 4 && (
            <>
              <p className="text-xs text-muted-foreground">The room's overall size; its walls bend ({plan.outline.length} corners). Change them with Room shape above the plan.</p>
              <Button variant="outline" size="sm" className="w-full" onClick={resetShape} data-reset-shape>
                <SquareIcon data-icon="inline-start" />
                {t("builder.resetToRectangle")}
              </Button>
            </>
          )}
        </fieldset>
      </PanelSection>
      {shows.floor && (
        <PanelSection name="settings-floor" title={t("builder.floor")} summary={FLOOR_TYPE_NAMES[plan.floorType]}>
          <FloorChoice
            value={plan.floorType}
            color={plan.floorColor}
            onPick={(floorType) => setRoom({ floorType, finish: { ...plan.finish, floorMaterial: floorType === plan.floorType ? plan.finish.floorMaterial : "" } })}
          />
          <FloorMaterialChoice
            type={plan.floorType}
            value={plan.finish.floorMaterial}
            onPick={(floorMaterial) => setRoom({ finish: { ...plan.finish, floorMaterial }, ...(naturalColor(floorMaterial) ? { floorColor: naturalColor(floorMaterial) } : {}) })}
          />
          {plan.floorType === FLOOR_TYPE.Tiles && <FloorTileShapeChoice plan={plan} color={plan.floorColor} />}
          <FloorColorChoice type={plan.floorType} value={plan.floorColor} tiles={floorTilePattern(plan.finish.fittings)}
            onPick={(floorColor) => setRoom({ floorColor })} />
          <div className="space-y-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                addZone("floor")

                // The 3D view can't place it: the plan can.
                if (focus === "3d") {
                  onPlan()
                }
              }}
              data-add-floor-zone
            >
              <PlusIcon data-icon="inline-start" />
              {t("builder.addAFloorArea")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("builder.partOfTheFloor")}</p>
          </div>
        </PanelSection>
      )}
      {shows.floor && isFitted(plan) && <FittingsFields plan={plan} />}
      {!surfaceView && finishes}
    </div>
  )
}

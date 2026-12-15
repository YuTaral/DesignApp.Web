import { RotateCwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BUILDER, ITEM_FORM, ITEM_SHAPE, LEG_SIDE } from "@/lib/constants"
import type { CatalogObject, ItemParts, Plan, PlanItem } from "../types"
import { isMountedShape, partsOf } from "../room/builder-store"
import { ChoiceChips } from "./choice-chips"
import { NumberField } from "./fields"
import { LightSwitch } from "./light-switch"
import { PanelSection } from "./panel-section"
import { wallLength } from "../room/room-outline"
import { SheenChips } from "./sheen-chips"
import { WallChoice } from "./wall-choice"
import { WorktopFields } from "./worktop-fields"
import { backsplashTilePattern } from "../room/tile-pattern"
import { lazyList, t } from "@/lib/i18n"

const LEG_SIDES = lazyList(() => [
  { value: LEG_SIDE.Left, name: t("builder.legLeft") },
  { value: LEG_SIDE.Right, name: t("builder.legRight") },
])

/** Edits properties that apply to an already placed product, using only the dialog's draft. */
export function EditObjectFields({ plan, item, worktopSpot, onChange }: {
  plan: Plan
  item: PlanItem
  worktopSpot: CatalogObject["worktop"]
  onChange: (change: Partial<PlanItem>) => void
}) {
  const wall = item.wall
  const parts = partsOf(item)
  const isP = item.form === ITEM_FORM.PShaped
  const isWindow = item.shape === ITEM_SHAPE.Window
  const raised = isWindow || isMountedShape(item.shape)
  const min = BUILDER.minPart
  const setPart = (change: Partial<ItemParts>) => {
    if (parts) {
      onChange({ parts: { ...parts, ...change } })
    }
  }

  return (
    <>
      <SheenChips value={item.sheen} onPick={(sheen) => onChange({ sheen })} />
      {parts && (
        <fieldset className="space-y-2" data-part-fields>
          <legend className="text-sm font-medium">{t("builder.partsCm")}</legend>
          <ChoiceChips
            label={isP ? t("builder.legAndChaiseOn") : t("builder.legOn")}
            chips={LEG_SIDES}
            value={parts.legLeft ? LEG_SIDE.Left : LEG_SIDE.Right}
            onPick={(side) => setPart({ legLeft: side === LEG_SIDE.Left })}
            attribute="leg-side"
          />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label={t("builder.backRunDepth")} value={parts.runDepth} min={min} max={Math.round(item.depth - min)} onCommit={(runDepth) => setPart({ runDepth })} />
            <NumberField label={t("builder.cornerLegWidth")} value={parts.legWidth} min={min} max={Math.round(item.width - min)} onCommit={(legWidth) => setPart({ legWidth })} />
            {isP && (
              <>
                <NumberField label={t("builder.chaiseWidth")} value={parts.chaiseWidth} min={parts.legWidth} max={item.width} onCommit={(chaiseWidth) => setPart({ chaiseWidth })} />
                <NumberField label={t("builder.chaiseDepth")} value={parts.chaiseDepth} min={min} max={Math.round(item.depth - parts.runDepth)} onCommit={(chaiseDepth) => setPart({ chaiseDepth })} />
              </>
            )}
          </div>
        </fieldset>
      )}
      {wall == null ? (
        <Button type="button" className="w-fit" variant="outline" onClick={() => onChange({ rotation: (item.rotation + BUILDER.rotationStep) % 360 })} data-edit-rotate>
          <RotateCwIcon data-icon="inline-start" />
          {t("builder.turn", { degrees: item.rotation })}
        </Button>
      ) : (
        <PanelSection name="settings-place" title={t("builder.place")} defaultOpen>
          <WallChoice plan={plan} value={wall} label={t("builder.wall")} onPick={(next) => {
            const width = Math.min(item.width, wallLength(plan, next))
            const x = Math.max(width / 2, Math.min(item.x, wallLength(plan, next) - width / 2))

            onChange({ wall: next, width, x })
          }} />
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              label={t("builder.fromLeftCorner")}
              value={Math.round(Math.max(0, item.x - item.width / 2))}
              min={0}
              max={Math.max(0, Math.round(wallLength(plan, wall) - item.width))}
              onCommit={(left) => onChange({ x: left + item.width / 2 })}
            />
            {raised && (
              <NumberField
                label={t("builder.aboveTheFloor")}
                value={item.elevation}
                min={0}
                max={Math.max(0, Math.round(plan.height * 100 - item.height))}
                onCommit={(elevation) => onChange({ elevation })}
              />
            )}
          </div>
        </PanelSection>
      )}
      <LightSwitch plan={plan} item={item} onChange={(lit) => onChange({ lit })} />
      {wall == null && !item.kitchen && <WorktopFields worktop={item.worktop ?? null} known={worktopSpot} tileDefault={backsplashTilePattern(plan.finish.fittings)} onChange={(worktop) => onChange({ worktop })} />}
    </>
  )
}

import { ArrowLeftIcon, ArrowRightIcon, CopyIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  CABINET_FRONTS, CABINET_FRONTS_NAMES, HANDLE_STYLE, HANDLE_STYLE_NAMES, KITCHEN, KITCHEN_LOWER, KITCHEN_LOWER_NAMES, KITCHEN_MIDDLE, KITCHEN_MIDDLE_NAMES,
  KITCHEN_PANEL, KITCHEN_PANEL_NAMES, KITCHEN_UPPER, KITCHEN_UPPER_NAMES, SWATCHES,
  type CabinetFronts, type HandleStyle, type KitchenLower, type KitchenMiddle, type KitchenPanel, type KitchenUpper,
} from "@/lib/constants"
import type { KitchenColumn, KitchenLayout, KitchenWallStyle } from "../types"
import { ChoiceChips, type Chip } from "./choice-chips"
import { PanelSection } from "./panel-section"
import { ColorChoice, NumberField } from "./fields"
import { isTallLower, kitchenWidth, tidyColumn, wallSpace, withKitchenColumns, withRowStyle } from "../room/kitchen"
import { t } from "@/lib/i18n"
import { lazyList } from "@/lib/i18n"

/** Backsplash height applies across the entire kitchen, independent of the selected modules. */
export function BacksplashHeight({ layout, onChange }: { layout: KitchenLayout; onChange: (layout: KitchenLayout) => void }) {
  return (
    <ChoiceChips<KitchenPanel>
      label={t("builder.backsplashHeight")}
      chips={PANELS}
      value={layout.panel ?? KITCHEN_PANEL.Standard}
      onPick={(panel) => onChange({ ...layout, panel })}
      attribute="kitchen-panel"
    />
  )
}

/** The chips of a list of choices, named as the user reads them. */
function chipsOf<T extends string>(values: readonly T[], names: Record<T, string>): Chip<T>[] {
  return values.map((value) => ({ value, name: names[value] }))
}

const BASE_UNITS = lazyList(() => chipsOf(Object.values(KITCHEN_LOWER).filter((lower) => !isTallLower(lower)), KITCHEN_LOWER_NAMES))
const TALL_UNITS = lazyList(() => chipsOf(KITCHEN.tall.filter((kind) => kind !== KITCHEN_LOWER.DoubleOvenTower), KITCHEN_LOWER_NAMES))
const MIDDLE = lazyList(() => chipsOf(Object.values(KITCHEN_MIDDLE), KITCHEN_MIDDLE_NAMES))
const UPPER = lazyList(() => chipsOf(Object.values(KITCHEN_UPPER), KITCHEN_UPPER_NAMES))
/** What a second row can be: cabinets or shelves (never a hood), or no second row. */
const SECOND = lazyList(() => UPPER.filter((chip) => chip.value !== KITCHEN_UPPER.Hood).map((chip) => (chip.value === KITCHEN_UPPER.None ? { ...chip, name: t("builder.noSecondRow") } : chip)))
/** The wall choices a second row can stand on. */
const STACKS: readonly KitchenUpper[] = [KITCHEN_UPPER.Cabinet, KITCHEN_UPPER.GlassCabinet, KITCHEN_UPPER.OpenShelves]
/** The room's own style, as a chip beside the door styles and handles of a row. */
const ROOM = "room"
/** A row's color: the kitchen's, or its own. */
const OWN = lazyList(() => [{ value: ROOM, name: t("builder.kitchens") }, { value: "own", name: t("builder.ownColor") }])
const FRONTS = lazyList(() => [{ value: ROOM, name: t("builder.rooms") }, ...Object.values(CABINET_FRONTS).map((value) => ({ value, name: CABINET_FRONTS_NAMES[value].name }))])
const HANDLES = lazyList(() => [{ value: ROOM, name: t("builder.rooms") }, ...Object.values(HANDLE_STYLE).map((value) => ({ value, name: HANDLE_STYLE_NAMES[value].name }))])
const PANELS = lazyList(() => chipsOf(Object.values(KITCHEN_PANEL), KITCHEN_PANEL_NAMES))

/** Only cabinet fronts use the room's hardware. Appliances carry their own fixed pulls. */
const CABINET_UNITS: readonly KitchenLower[] = [
  KITCHEN_LOWER.Cabinet, KITCHEN_LOWER.Drawers, KITCHEN_LOWER.Sink, KITCHEN_LOWER.Hob,
  KITCHEN_LOWER.TallCabinet, KITCHEN_LOWER.Pantry, KITCHEN_LOWER.OvenTower, KITCHEN_LOWER.DoubleOvenTower,
]

/** The same independent handle choices for each run of cabinet fronts. */
function HandleChoice({ row, values, onChange }: {
  row: string
  values: (HandleStyle | null | undefined)[]
  onChange: (handles: HandleStyle | null) => void
}) {
  return (
    <ChoiceChips<string> label={t("builder.handles")} chips={HANDLES} value={common(values.map((value) => value ?? ROOM))}
      attribute={"kitchen-" + row + "-handles"} onPick={(value) => onChange(value === ROOM ? null : value as HandleStyle)} />
  )
}

/** A field shows a selected value only when every selected module has it. */
function common<T>(values: readonly T[]): T | null {
  return values.length && values.every((value) => value === values[0]) ? values[0] : null
}

/**
 * One row of wall cabinets of the picked module: what hangs there, how high it is (0 for as high as the space leaves it),
 * and, for cabinets, its own door style and handles instead of the room's.
 * @param props.title - What the row is.
 * @param props.attribute - Names its chips for tests (`data-kitchen-<attribute>`).
 * @param props.types - What the row can be.
 * @param props.rows - The selected modules' units and styles in this row.
 * @param props.base - The kitchen's color, shown while the row has none of its own.
 * @param props.onKind - Picks what hangs there.
 * @param props.onStyle - Takes its changed style.
 */
function WallRow({ title, attribute, types, rows, base, onKind, onStyle }: {
  title: string
  attribute: string
  types: Chip<KitchenUpper>[]
  rows: { kind: KitchenUpper; style?: KitchenWallStyle }[]
  base: string
  onKind: (kind: KitchenUpper) => void
  onStyle: (style: Partial<KitchenWallStyle>) => void
}) {
  const kind = common(rows.map((row) => row.kind))
  const hung = rows.every((row) => row.kind !== KITCHEN_UPPER.None)
  const tintable = hung && rows.every((row) => row.kind !== KITCHEN_UPPER.Hood)
  const doors = rows.every((row) => row.kind === KITCHEN_UPPER.Cabinet || row.kind === KITCHEN_UPPER.GlassCabinet)
  const colors = rows.map((row) => row.style?.color ?? null)
  const color = common(colors)

  return (
    <div className="space-y-2 rounded-lg border bg-background/40 p-2" data-kitchen-row={attribute}>
      <PanelSection name={"kitchen-" + attribute} title={title} defaultOpen>
        <ChoiceChips<KitchenUpper> hideLabel label={title} chips={types} value={kind} onPick={onKind} attribute={"kitchen-" + attribute} />
        {hung && (
          <div className="w-40">
            <NumberField label={t("builder.heightCm0Automatic")} value={common(rows.map((row) => row.style?.height ?? 0))} min={0} max={KITCHEN.maxRow} onCommit={(height) => onStyle({ height })} />
          </div>
        )}
        {tintable && (
          <>
            <ChoiceChips<string> label={t("builder.color")} chips={OWN} value={common(colors.map((value) => value ? "own" : ROOM))} attribute={"kitchen-" + attribute + "-color"}
              onPick={(pick) => onStyle({ color: pick === ROOM ? null : (color ?? base) })} />
            {colors.some(Boolean) && (
              <ColorChoice compact label={t("builder.rowColor")} value={color ?? base} mixed={color === null} colors={SWATCHES} onPick={(color) => onStyle({ color })} />
            )}
          </>
        )}
        {doors && (
          <>
            <ChoiceChips<string> label={t("builder.doors")} chips={FRONTS} value={common(rows.map((row) => row.style?.front ?? ROOM))} attribute={"kitchen-" + attribute + "-front"}
              onPick={(front) => onStyle({ front: front === ROOM ? null : (front as CabinetFronts) })} />
            <HandleChoice row={attribute} values={rows.map((row) => row.style?.handles)} onChange={(handles) => onStyle({ handles })} />
          </>
        )}
      </PanelSection>
    </div>
  )
}

/**
 * Edits the selected fitted-kitchen modules. Shared fields apply to the entire selection, while changes to the order
 * and number of modules use one selected module as their reference.
 * @param props.layout - The modules.
 * @param props.color - The kitchen's own color, which a wall row takes unless it has one of its own.
 * @param props.height - The kitchen's height in cm, which leaves the wall cabinets their room.
 * @param props.maxWidth - The widest the fitted kitchen can be in cm.
 * @param props.selected - The indexes shared with the 3D selection.
 * @param props.onPick - Selects or toggles one module.
 * @param props.onSelect - Sets selection after a structural edit.
 * @param props.onChange - Takes the changed modules.
 */
export function KitchenFields({ layout, color, height, maxWidth, selected, onPick, onSelect, onChange }: {
  layout: KitchenLayout
  color: string
  height: number
  maxWidth: number
  selected: readonly number[]
  onPick: (index: number, toggle: boolean) => void
  onSelect: (indexes: number[]) => void
  onChange: (layout: KitchenLayout) => void
}) {
  const count = layout.columns.length
  const at = selected[0]
  const single = selected.length === 1
  const picked = selected.map((index) => layout.columns[index])
  const tall = common(picked.map((column) => isTallLower(column.lower)))
  const lowerTitle = tall ? t("builder.tallUnits") : t("builder.baseUnits")
  const hob = picked.some((column) => column.lower === KITCHEN_LOWER.Hob)
  const full = count >= KITCHEN.maxModules
  const change = (next: Partial<KitchenColumn>) => onChange(withKitchenColumns(layout, selected, () => next))
  const style = (row: "upperStyle" | "upper2Style", next: Partial<KitchenWallStyle>) =>
    onChange(withKitchenColumns(layout, selected, (column) => ({ [row]: withRowStyle(column[row], next) })))
  const selectedWidth = picked.reduce((sum, column) => sum + column.width, 0)
  const moduleMax = Math.min(KITCHEN.maxModule, Math.floor((maxWidth - kitchenWidth(layout) + selectedWidth) / Math.max(1, picked.length)))

  const insert = (index: number, module: KitchenColumn) => {
    const columns = [...layout.columns]

    columns.splice(index, 0, module)
    onChange({ ...layout, columns })
    onSelect([index])
  }

  const move = (to: number) => {
    const columns = [...layout.columns]
    const [module] = columns.splice(at, 1)

    columns.splice(to, 0, module)
    onChange({ ...layout, columns })
    onSelect([to])
  }

  const remove = () => {
    onChange({ ...layout, columns: layout.columns.filter((_, index) => index !== at) })
    onSelect([Math.max(0, at - 1)])
  }

  return (
    <fieldset className="min-w-0 space-y-3 rounded-xl border px-3 py-3" data-kitchen-fields>
      <legend className="px-1 text-sm font-medium">{t("builder.kitchenModules")}</legend>
      <p className="text-xs text-muted-foreground">
        {t("builder.kitchenLeftToRight", { count, width: kitchenWidth(layout) })}
      </p>
      <p className="text-sm font-medium" role="status" data-kitchen-picked>
        {single ? <>{KITCHEN_LOWER_NAMES[picked[0].lower]}, {picked[0].width} cm <span className="font-normal text-muted-foreground">{t("builder.moduleNofM", { n: at + 1, total: count })}</span></>
          : picked.length ? t("builder.modulesSelected", { count: picked.length }) : t("builder.selectModule")}
      </p>
      <div className="flex items-end gap-1 overflow-x-auto pb-1" role="group" aria-label={t("builder.kitchenModules")} data-kitchen-strip>
        {layout.columns.map((module, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={selected.includes(index)}
            title={`${KITCHEN_LOWER_NAMES[module.lower]}, ${module.width} ${t("unit.cm")}`}
            style={{ flex: `${module.width} 1 0` }}
            className={cn(
              "min-h-11 min-w-11 rounded-lg border px-1 py-1.5 text-center text-[11px] leading-tight outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              isTallLower(module.lower) ? "h-20" : "h-14",
              selected.includes(index) && "border-primary bg-accent text-accent-foreground ring-1 ring-primary hover:bg-accent"
            )}
            onClick={(event) => onPick(index, event.ctrlKey || event.metaKey)}
            data-kitchen-module={index}
            data-kitchen-lower={module.lower}
          >
            <span className="block truncate">{KITCHEN_LOWER_NAMES[module.lower]}</span>
            <span className="block text-muted-foreground">{module.width}</span>
          </button>
        ))}
      </div>

      {picked.length > 0 && <div className="space-y-3 rounded-lg bg-muted/40 p-3" data-kitchen-module-fields>
        <div role="group" aria-label={t("builder.unitType")} className="grid grid-cols-2 gap-1 rounded-xl border bg-background p-1">
          {[false, true].map((fullHeight) => (
            <Button key={String(fullHeight)} type="button" variant={tall === fullHeight ? "default" : "ghost"}
              aria-pressed={tall === fullHeight} data-kitchen-unit={fullHeight ? "tall" : "base"}
              onClick={() => {
                if (tall !== fullHeight) {
                  // Preserve the appliances already in the requested group in a mixed selection.
                  onChange(withKitchenColumns(layout, selected, (column) => isTallLower(column.lower) === fullHeight
                    ? {} : { lower: fullHeight ? KITCHEN_LOWER.TallCabinet : KITCHEN_LOWER.Cabinet }))
                }
              }}>
              {fullHeight ? t("builder.cabinetTall") : t("builder.cabinetBase")}
            </Button>
          ))}
        </div>
        {tall === null ? (
          <p className="text-xs text-muted-foreground">{t("builder.mixedUnitTypesChoose")}</p>
        ) : (
          <PanelSection key={lowerTitle} name={tall ? "kitchen-tall" : "kitchen-base"} title={lowerTitle} defaultOpen>
            <ChoiceChips<KitchenLower>
              hideLabel label={lowerTitle}
              chips={tall ? TALL_UNITS : BASE_UNITS}
              value={common(picked.map((column) => column.lower))}
              onPick={(lower) => change({ lower })}
              attribute="kitchen-lower"
            />
            {picked.every((column) => CABINET_UNITS.includes(column.lower)) && (
              <HandleChoice row="lower" values={picked.map((column) => column.lowerHandles)}
                onChange={(lowerHandles) => change({ lowerHandles })} />
            )}
          </PanelSection>
        )}
        {tall === false && (
          <>
            {hob ? (
              <p className="text-xs text-muted-foreground" data-kitchen-hob-note>{t("builder.nothingStandsOnA")}</p>
            ) : (
              <PanelSection name="kitchen-middle" title={t("builder.onTheWorktop")} defaultOpen>
                <ChoiceChips<KitchenMiddle>
                  hideLabel label={t("builder.onTheWorktop")}
                  chips={MIDDLE}
                  value={common(picked.map((column) => column.middle))}
                  onPick={(middle) => change({ middle })}
                  attribute="kitchen-middle"
                />
              </PanelSection>
            )}
            <p className="text-xs text-muted-foreground" data-kitchen-wall-space>
              Room for wall cabinets: {wallSpace(height)} cm (a second row shares it with the first).
            </p>
            <WallRow
              title={t("builder.onTheWallAbove")}
              attribute="upper"
              types={UPPER}
              rows={picked.map((column) => ({ kind: column.upper, style: column.upperStyle }))}
              base={color}
              onKind={(upper) => change({ upper })}
              onStyle={(next) => style("upperStyle", next)}
            />
            {picked.every((column) => STACKS.includes(column.upper)) && (
              <WallRow
                title={t("builder.secondRowAboveThat")}
                attribute="upper2"
                types={SECOND}
                rows={picked.map((column) => ({ kind: column.upper2 ?? KITCHEN_UPPER.None, style: column.upper2Style }))}
                base={color}
                onKind={(upper2) => change({ upper2 })}
                onStyle={(next) => style("upper2Style", next)}
              />
            )}
          </>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-28">
            <NumberField key={selected.join(",")} label={t("builder.moduleWidthCm")} value={common(picked.map((column) => column.width))}
              min={KITCHEN.minModule} max={moduleMax} onCommit={(width) => change({ width })} />
          </div>
          <Button type="button" variant="outline" size="xs" disabled={!single || at === 0} onClick={() => move(at - 1)} aria-label={t("builder.moveTheModuleLeft")} data-kitchen-left>
            <ArrowLeftIcon data-icon="inline-start" />
            {t("builder.left")}
          </Button>
          <Button type="button" variant="outline" size="xs" disabled={!single || at === count - 1} onClick={() => move(at + 1)} aria-label={t("builder.moveTheModuleRight")} data-kitchen-right>
            {t("builder.right")}
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <Button type="button" variant="outline" size="xs" disabled={!single || full} onClick={() => insert(at + 1, tidyColumn(picked[0]))} data-kitchen-copy>
            <CopyIcon data-icon="inline-start" />
            {t("builder.copy")}
          </Button>
          <Button type="button" variant="outline" size="xs" disabled={!single || count <= 1} onClick={remove} data-kitchen-remove>
            <Trash2Icon data-icon="inline-start" />
            {t("builder.remove")}
          </Button>
        </div>
      </div>}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!single || full}
        onClick={() => insert(at + 1, { width: KITCHEN.newModule, lower: KITCHEN_LOWER.Cabinet, middle: KITCHEN_MIDDLE.None, upper: KITCHEN_UPPER.Cabinet })}
        data-kitchen-add
      >
        <PlusIcon data-icon="inline-start" />
        {t("builder.addAModuleAfter")}
      </Button>
      {full && <p className="text-xs text-muted-foreground">A kitchen has up to {KITCHEN.maxModules} modules.</p>}
    </fieldset>
  )
}

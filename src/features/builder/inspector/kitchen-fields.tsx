import { useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, CopyIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  CABINET_FRONTS, CABINET_FRONTS_NAMES, HANDLE_STYLE, HANDLE_STYLE_NAMES, KITCHEN, KITCHEN_LOWER, KITCHEN_LOWER_NAMES, KITCHEN_MIDDLE, KITCHEN_MIDDLE_NAMES,
  KITCHEN_PANEL, KITCHEN_PANEL_NAMES, KITCHEN_UPPER, KITCHEN_UPPER_NAMES, SWATCHES,
  type CabinetFronts, type HandleStyle, type KitchenLower, type KitchenMiddle, type KitchenPanel, type KitchenUpper,
} from "@/lib/constants"
import type { KitchenLayout, KitchenWallStyle } from "../types"
import { ChoiceChips, type Chip } from "./choice-chips"
import { ColorChoice, NumberField } from "./fields"
import { isTallLower, kitchenWidth, tidyColumn, wallSpace, withColumn, withRowStyle } from "../room/kitchen"

/** The chips of a list of choices, named as the user reads them. */
function chipsOf<T extends string>(values: readonly T[], names: Record<T, string>): Chip<T>[] {
  return values.map((value) => ({ value, name: names[value] }))
}

const BASE_UNITS = chipsOf(Object.values(KITCHEN_LOWER).filter((lower) => !isTallLower(lower)), KITCHEN_LOWER_NAMES)
const TALL_UNITS = chipsOf(KITCHEN.tall, KITCHEN_LOWER_NAMES)
const MIDDLE = chipsOf(Object.values(KITCHEN_MIDDLE), KITCHEN_MIDDLE_NAMES)
const UPPER = chipsOf(Object.values(KITCHEN_UPPER), KITCHEN_UPPER_NAMES)
/** What a second row can be: cabinets or shelves (never a hood), or no second row. */
const SECOND = UPPER.filter((chip) => chip.value !== KITCHEN_UPPER.Hood).map((chip) => (chip.value === KITCHEN_UPPER.None ? { ...chip, name: "No second row" } : chip))
/** The wall choices a second row can stand on. */
const STACKS: readonly KitchenUpper[] = [KITCHEN_UPPER.Cabinet, KITCHEN_UPPER.GlassCabinet, KITCHEN_UPPER.OpenShelves]
/** The room's own style, as a chip beside the door styles and handles of a row. */
const ROOM = "room"
/** A row's color: the kitchen's, or its own. */
const OWN = [{ value: ROOM, name: "Kitchen's" }, { value: "own", name: "Own color" }]
const FRONTS = [{ value: ROOM, name: "Room's" }, ...Object.values(CABINET_FRONTS).map((value) => ({ value, name: CABINET_FRONTS_NAMES[value].name }))]
const HANDLES = [{ value: ROOM, name: "Room's" }, ...Object.values(HANDLE_STYLE).map((value) => ({ value, name: HANDLE_STYLE_NAMES[value].name }))]
const PANELS = chipsOf(Object.values(KITCHEN_PANEL), KITCHEN_PANEL_NAMES)

/**
 * One row of wall cabinets of the picked module: what hangs there, how high it is (0 for as high as the space leaves it),
 * and, for cabinets, its own door style and handles instead of the room's.
 * @param props.title - What the row is.
 * @param props.attribute - Names its chips for tests (`data-kitchen-<attribute>`).
 * @param props.types - What the row can be.
 * @param props.kind - What hangs there now.
 * @param props.base - The kitchen's color, shown while the row has none of its own.
 * @param props.style - Its height, doors and handles.
 * @param props.onKind - Picks what hangs there.
 * @param props.onStyle - Takes its changed style.
 */
function WallRow({ title, attribute, types, kind, base, style, onKind, onStyle }: {
  title: string
  attribute: string
  types: Chip<KitchenUpper>[]
  kind: KitchenUpper
  base: string
  style: KitchenWallStyle | undefined
  onKind: (kind: KitchenUpper) => void
  onStyle: (style: KitchenWallStyle) => void
}) {
  const hung = kind !== KITCHEN_UPPER.None
  const doors = kind === KITCHEN_UPPER.Cabinet || kind === KITCHEN_UPPER.GlassCabinet

  return (
    <div className="space-y-2 rounded-lg border bg-background/40 p-2" data-kitchen-row={attribute}>
      <ChoiceChips<KitchenUpper> label={title} chips={types} value={kind} onPick={onKind} attribute={"kitchen-" + attribute} />
      {hung && (
        <div className="w-40">
          <NumberField label="Height (cm, 0 = automatic)" value={style?.height ?? 0} min={0} max={KITCHEN.maxRow} onCommit={(height) => onStyle(withRowStyle(style, { height }))} />
        </div>
      )}
      {hung && kind !== KITCHEN_UPPER.Hood && (
        <>
          <ChoiceChips<string> label="Color" chips={OWN} value={style?.color ? "own" : ROOM} attribute={"kitchen-" + attribute + "-color"}
            onPick={(pick) => onStyle(withRowStyle(style, { color: pick === ROOM ? null : (style?.color ?? base) }))} />
          {style?.color && (
            <ColorChoice compact label="Row color" value={style.color} colors={SWATCHES} onPick={(color) => onStyle(withRowStyle(style, { color }))} />
          )}
        </>
      )}
      {doors && (
        <>
          <ChoiceChips<string> label="Doors" chips={FRONTS} value={style?.front ?? ROOM} attribute={"kitchen-" + attribute + "-front"}
            onPick={(front) => onStyle(withRowStyle(style, { front: front === ROOM ? null : (front as CabinetFronts) }))} />
          <ChoiceChips<string> label="Handles" chips={HANDLES} value={style?.handles ?? ROOM} attribute={"kitchen-" + attribute + "-handles"}
            onPick={(handles) => onStyle(withRowStyle(style, { handles: handles === ROOM ? null : (handles as HandleStyle) }))} />
        </>
      )}
    </div>
  )
}

/**
 * The modules of a fitted kitchen: a strip of its modules from left to right (each as wide as it is), and for the module
 * picked: what stands on the floor (a base unit, an appliance or a tall unit), what sits on its worktop and what hangs
 * above it, its width, and where it is in the run (move, copy or remove it). Add a module after the one picked.
 * @param props.layout - The modules.
 * @param props.color - The kitchen's own color, which a wall row takes unless it has one of its own.
 * @param props.height - The kitchen's height in cm, which leaves the wall cabinets their room.
 * @param props.onChange - Takes the changed modules.
 */
export function KitchenFields({ layout, color, height, onChange }: { layout: KitchenLayout; color: string; height: number; onChange: (layout: KitchenLayout) => void }) {
  const [picked, setPicked] = useState(0)
  const count = layout.columns.length
  const at = Math.min(picked, count - 1)
  const column = layout.columns[at]
  const tall = isTallLower(column.lower)
  const full = count >= KITCHEN.maxModules
  const change = (next: Partial<typeof column>) => onChange(withColumn(layout, at, next))

  const insert = (index: number, module: typeof column) => {
    const columns = [...layout.columns]

    columns.splice(index, 0, module)
    onChange({ ...layout, columns })
    setPicked(index)
  }

  const move = (to: number) => {
    const columns = [...layout.columns]
    const [module] = columns.splice(at, 1)

    columns.splice(to, 0, module)
    onChange({ ...layout, columns })
    setPicked(to)
  }

  const remove = () => {
    onChange({ ...layout, columns: layout.columns.filter((_, index) => index !== at) })
    setPicked(Math.max(0, at - 1))
  }

  return (
    <fieldset className="min-w-0 space-y-3 rounded-xl border px-3 py-3" data-kitchen-fields>
      <legend className="px-1 text-sm font-medium">Kitchen modules</legend>
      <p className="text-xs text-muted-foreground">
        From left to right as you face it: {count} module{count === 1 ? "" : "s"}, {kitchenWidth(layout)} cm. Pick one to change it.
      </p>
      <p className="text-sm font-medium" data-kitchen-picked>
        {KITCHEN_LOWER_NAMES[column.lower]}, {column.width} cm <span className="font-normal text-muted-foreground">(module {at + 1} of {count})</span>
      </p>
      <div className="flex items-end gap-1 overflow-x-auto pb-1" role="group" aria-label="Kitchen modules" data-kitchen-strip>
        {layout.columns.map((module, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={index === at}
            title={`${KITCHEN_LOWER_NAMES[module.lower]}, ${module.width} cm`}
            style={{ flex: `${module.width} 1 0` }}
            className={cn(
              "min-h-11 min-w-11 rounded-lg border px-1 py-1.5 text-center text-[11px] leading-tight outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              isTallLower(module.lower) ? "h-20" : "h-14",
              index === at && "border-primary bg-accent text-accent-foreground ring-1 ring-primary hover:bg-accent"
            )}
            onClick={() => setPicked(index)}
            data-kitchen-module={index}
            data-kitchen-lower={module.lower}
          >
            <span className="block truncate">{KITCHEN_LOWER_NAMES[module.lower]}</span>
            <span className="block text-muted-foreground">{module.width}</span>
          </button>
        ))}
      </div>

      <ChoiceChips<KitchenPanel>
        label="Backsplash height"
        chips={PANELS}
        value={layout.panel ?? KITCHEN_PANEL.Standard}
        onPick={(panel) => onChange({ ...layout, panel })}
        attribute="kitchen-panel"
      />

      <div className="space-y-3 rounded-lg bg-muted/40 p-3" data-kitchen-module-fields>
        <ChoiceChips<KitchenLower>
          label="Base units and appliances"
          chips={BASE_UNITS}
          value={tall ? null : column.lower}
          onPick={(lower) => change({ lower })}
          attribute="kitchen-lower"
        />
        <ChoiceChips<KitchenLower>
          label="Tall units"
          chips={TALL_UNITS}
          value={tall ? column.lower : null}
          onPick={(lower) => change({ lower })}
          attribute="kitchen-lower"
        />
        {tall ? (
          <p className="text-xs text-muted-foreground">A tall unit fills the whole height: nothing sits on its worktop or hangs above it.</p>
        ) : (
          <>
            {column.lower === KITCHEN_LOWER.Hob ? (
              <p className="text-xs text-muted-foreground" data-kitchen-hob-note>Nothing stands on a hob: the worktop above it stays clear.</p>
            ) : (
              <ChoiceChips<KitchenMiddle>
                label="On the worktop"
                chips={MIDDLE}
                value={column.middle}
                onPick={(middle) => change({ middle })}
                attribute="kitchen-middle"
              />
            )}
            <p className="text-xs text-muted-foreground" data-kitchen-wall-space>
              Room for wall cabinets: {wallSpace(height)} cm (a second row shares it with the first).
            </p>
            <WallRow
              title="On the wall above"
              attribute="upper"
              types={UPPER}
              kind={column.upper}
              base={color}
              style={column.upperStyle}
              onKind={(upper) => change({ upper })}
              onStyle={(upperStyle) => change({ upperStyle })}
            />
            {STACKS.includes(column.upper) && (
              <WallRow
                title="Second row above that"
                attribute="upper2"
                types={SECOND}
                kind={column.upper2 ?? KITCHEN_UPPER.None}
                base={color}
                style={column.upper2Style}
                onKind={(upper2) => change({ upper2 })}
                onStyle={(upper2Style) => change({ upper2Style })}
              />
            )}
          </>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-28">
            <NumberField label="Module width (cm)" value={column.width} min={KITCHEN.minModule} max={KITCHEN.maxModule} onCommit={(width) => change({ width })} />
          </div>
          <Button type="button" variant="outline" size="xs" disabled={at === 0} onClick={() => move(at - 1)} aria-label="Move the module left" data-kitchen-left>
            <ArrowLeftIcon data-icon="inline-start" />
            Left
          </Button>
          <Button type="button" variant="outline" size="xs" disabled={at === count - 1} onClick={() => move(at + 1)} aria-label="Move the module right" data-kitchen-right>
            Right
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <Button type="button" variant="outline" size="xs" disabled={full} onClick={() => insert(at + 1, tidyColumn({ ...column }))} data-kitchen-copy>
            <CopyIcon data-icon="inline-start" />
            Copy
          </Button>
          <Button type="button" variant="outline" size="xs" disabled={count <= 1} onClick={remove} data-kitchen-remove>
            <Trash2Icon data-icon="inline-start" />
            Remove
          </Button>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={full}
        onClick={() => insert(at + 1, { width: KITCHEN.newModule, lower: KITCHEN_LOWER.Cabinet, middle: KITCHEN_MIDDLE.None, upper: KITCHEN_UPPER.Cabinet })}
        data-kitchen-add
      >
        <PlusIcon data-icon="inline-start" />
        Add a module after this one
      </Button>
      {full && <p className="text-xs text-muted-foreground">A kitchen has up to {KITCHEN.maxModules} modules.</p>}
    </fieldset>
  )
}

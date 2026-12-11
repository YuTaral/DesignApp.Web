import { useMemo, useState } from "react"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { ScreenLayout } from "@/components/screen-layout"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { BUILDER, ITEM_FORM, ITEM_SHAPE, KITCHEN, MESSAGES, SWATCHES, WORKTOP_SPOT } from "@/lib/constants"
import { withArticle } from "@/lib/utils"
import type { CatalogObject, Plan, PlanItem } from "../types"
import { acceptsDecorations, hasParts, inVariation, isDoorway, isMountedShape, isWallShape, itemOf, placeItem, toVariation, useBuilderStore, withParts } from "../room/builder-store"
import { CoveringFields } from "./covering-fields"
import { catalogDesigns } from "../catalog/catalog-designs"
import { EditObjectFields } from "./edit-object-fields"
import { ColorChoice, NumberField } from "./fields"
import { defaultKitchen, fitKitchen, kitchenRange, kitchenWidth } from "../room/kitchen"
import { KitchenFields } from "./kitchen-fields"
import { isCeilingLight } from "../room/lights"
import { pickedMaterial } from "../room/materials"
import { ObjectPreviewView } from "./object-preview-view"
import { ObjectStyleChoice } from "../catalog/object-style"
import { nearestWall, wallLength, wallName, wallPoint } from "../room/room-outline"
import { hasCustomTableTop, hasEqualTableSides, hasTableTop, TABLE_TOP_NAMES, tableDisplayLabel, tableTopForm, type TableTopForm } from "../room/table-top"
import { backsplashTilePattern } from "../room/tile-pattern"
import { WorktopFields } from "./worktop-fields"

/** The plan item an edit changes, which of its catalog variants it is, and what saves the draft. */
export type EditSource = { item: PlanItem; variantIndex: number; onSave: (item: PlanItem) => void }

/**
 * The Add / Edit object page: the product's preview and choices (type, color, material, style, size) in a local draft, shared by the
 * catalog, Other objects and editing from the plan.
 * @param props.plan - The room.
 * @param props.object - The catalog object being added (null when editing an item that has none).
 * @param props.wall - The wall a wall item is added to.
 * @param props.edit - The item being edited, instead of adding a catalog object.
 * @param props.onClose - Called when the page is left for good (added, saved or cancelled).
 */
export function ObjectScreen({ plan, object, wall, edit, onClose }: {
  plan: Plan
  object: CatalogObject | null
  wall: number
  edit?: EditSource
  onClose: () => void
}) {
  const add = useBuilderStore((state) => state.add)
  const variants = object?.variants ?? []
  const [chosen, setChosen] = useState(edit?.variantIndex ?? 0)
  const [value, setValue] = useState<PlanItem>(() => {
    if (edit) {
      return edit.item
    }

    const first = variants[0]
    const base = itemOf(inVariation(object!, first), plan)

    const wallItem = isWallShape(first.shape)

    return { ...base, x: wallItem ? wallLength(plan, wall) / 2 : 0, y: 0, wall: wallItem ? wall : null, elevation: first.elevation, style: null }
  })
  const draft = useMemo(() => withParts(value), [value])
  const kitchen = draft.kitchen ?? null
  const variant = variants[chosen]
  const onWall = draft.wall != null
  const hung = isMountedShape(draft.shape)
  const hanging = isCeilingLight(draft.shape)
  const table = hasTableTop(draft)
  const topForm = table ? tableTopForm(draft) : draft.form
  const equalSides = hasEqualTableSides(topForm)
  const wallContext = onWall && (draft.shape === ITEM_SHAPE.Window || isDoorway(draft.shape))
  const previewItem = useMemo(() => wallContext ? placeItem(plan, draft, !edit) : draft, [plan, draft, wallContext, edit])
  const material = draft.material ?? ""
  const materials = [...new Set([...(variant?.materials ?? object?.materials ?? []), ...(material ? [material] : [])])]
  const displayLabel = tableDisplayLabel(draft)
  const name = displayLabel.charAt(0).toUpperCase() + displayLabel.slice(1)
  const maxWidth = edit && draft.wall != null ? Math.round(wallLength(plan, draft.wall)) : BUILDER.item.max
  const maxHeight = edit && onWall ? Math.round(plan.height * 100) : BUILDER.item.max
  const update = (change: Partial<PlanItem>) => setValue((previous) => ({ ...previous, ...change }))

  const choose = (index: number) => {
    const next = variants[index]
    // A fitted kitchen's run starts again with the modules of the length chosen.
    const change = { ...toVariation(next, plan.height * 100), ...(object?.key === KITCHEN.catalogKey ? { kitchen: defaultKitchen(next.width) } : {}) }
    const decorated = acceptsDecorations(next.shape)

    setChosen(index)
    setValue((previous) => {
      const currentChoices = catalogDesigns(previous.label, previous.style)
      const nextChoices = catalogDesigns(next.label)
      const style = previous.style && currentChoices?.includes(previous.style) && !nextChoices?.includes(previous.style)
        ? null : previous.style
      // A material the next type isn't made of gives way to its usual one.
      const unmade = variant?.materials.includes(previous.material ?? "") && !next.materials.includes(previous.material ?? "")
      const kept = { ...previous, material: unmade ? next.material : previous.material }

      if (isWallShape(next.shape)) {
        const place = previous.wall != null ? { wall: previous.wall, along: previous.x }
          : edit ? nearestWall(plan, previous.x, previous.y) : { wall, along: wallLength(plan, wall) / 2 }
        const elevation = isDoorway(next.shape) ? 0
          : edit && previous.wall != null && !isDoorway(previous.shape) ? previous.elevation : next.elevation

        return { ...kept, ...change, style, wall: place.wall, x: place.along, y: 0, elevation, rotation: 0,
          covering: next.shape === ITEM_SHAPE.Window ? previous.covering : null, worktop: null,
          decorations: decorated ? previous.decorations : [] }
      }

      const point = edit && previous.wall != null ? wallPoint(plan, previous.wall, previous.x) : { x: previous.x, y: previous.y }
      const keepTop = hasCustomTableTop(previous.form) && hasTableTop(next)
      const side = Math.max(next.width, next.depth)
      const tableChange = keepTop ? { shape: ITEM_SHAPE.Table, form: previous.form,
        ...(hasEqualTableSides(previous.form) ? { width: side, depth: side } : {}) } : {}

      return { ...kept, ...change, ...tableChange, ...point, style, wall: null, elevation: 0, covering: null,
        worktop: next.shape === ITEM_SHAPE.Box ? previous.worktop : null, decorations: decorated ? previous.decorations : [] }
    })
  }

  const confirm = () => {
    if (edit) {
      if (value !== edit.item) {
        edit.onSave({ ...draft, label: draft.label.trim(), material: draft.material?.trim() })
      }
    } else if (object && variant) {
      const { color, shape, form, style, width, depth, height } = draft

      add({ ...inVariation(object, variant), color, material, shape, form, style, width, depth, height },
        onWall ? { wall, along: wallLength(plan, wall) / 2 } : undefined, draft.covering,
        draft.kitchen ? { kitchen: draft.kitchen, worktop: draft.worktop } : undefined)

      if (onWall) {
        toast.success(MESSAGES.wallItemAdded(variant.label, wallName(plan, wall)))
      }
    }

    onClose()
  }

  const title = edit ? "Edit " + (table ? displayLabel : edit.item.label) : "Add " + withArticle(displayLabel)
  const actions = (
    <>
      <Button variant="outline" onClick={onClose} data-add-cancel>Cancel</Button>
      {edit ? (
        <Button once disabled={!draft.label.trim()} onClick={confirm} data-save-object>Save changes</Button>
      ) : (
        <Button className="h-auto min-h-9 whitespace-normal" once onClick={confirm} data-add-object>
          <PlusIcon data-icon="inline-start" />
          Add {name}
        </Button>
      )}
    </>
  )

  return (
    <ScreenLayout
      title={title}
      description={edit ? "Review the preview and save your changes." : "Choose its type, color, material, style and size."}
      actions={actions}
      data-add-object-dialog
      data-edit-object-dialog={edit ? "" : undefined}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
        <div className="lg:sticky lg:top-4">
          <ObjectPreviewView plan={plan} item={previewItem} wallContext={wallContext} replaced={edit?.item} />
        </div>
        <div className="space-y-4">

          {draft.shape === ITEM_SHAPE.Window && (
            <fieldset className="min-w-0 space-y-2 rounded-xl border px-3 py-2">
              <legend className="px-1 text-sm font-medium">Curtains &amp; blinds</legend>
              <CoveringFields covering={draft.covering ?? null} onChange={(covering) => update({ covering })} />
            </fieldset>
          )}

          {edit && (
            <label className="grid gap-1 text-sm font-medium">
              Name
              <Input aria-label="Name" value={draft.label} maxLength={BUILDER.labelLength} onChange={(event) => update({ label: event.target.value })} />
            </label>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {variant && (
              <label className="grid gap-1 text-sm font-medium">
                {kitchen ? "Starting layout" : "Type"}
                <NativeSelect aria-label="Type" title={kitchen ? "Picking another starting layout replaces your modules" : undefined} value={variant.key} onChange={(event) => choose(event.target.selectedIndex)}>
                  {variants.map((v) => (
                    <option key={v.key} value={v.key} data-object-type={v.key}>
                      {v.name} · {v.width} × {isWallShape(v.shape) ? v.height : v.depth} cm
                    </option>
                  ))}
                </NativeSelect>
              </label>
            )}
            <label className="grid gap-1 text-sm font-medium">
              Material
              {object ? (
                <NativeSelect aria-label="Material" value={material} onChange={(event) => update(pickedMaterial(event.target.value))}>
                  <option value="">None</option>
                  {materials.map((made) => <option key={made} value={made}>{made}</option>)}
                </NativeSelect>
              ) : (
                <Input aria-label="Material" value={material} maxLength={BUILDER.materialLength} onChange={(event) => update({ material: event.target.value })} />
              )}
            </label>
            <ObjectStyleChoice shape={draft.shape} label={variant?.label ?? draft.label} value={draft.style} onPick={(style) => update({ style })} />
          </div>

          <ColorChoice compact label="Color" value={draft.color} colors={onWall && !hung ? BUILDER.frameColors : SWATCHES} onPick={(color) => update({ color })} />

          {table && (
            <label className="grid gap-1 text-sm font-medium">
              Tabletop shape
              <NativeSelect aria-label="Tabletop shape" value={topForm}
                onChange={(event) => {
                  const form = event.target.value as TableTopForm | typeof ITEM_FORM.LShaped
                  const side = Math.max(draft.width, draft.depth)

                  update({ shape: ITEM_SHAPE.Table, form, parts: null, ...(hasEqualTableSides(form) ? { width: side, depth: side } : {}) })
                }}>
                {(hasParts(draft) || variant?.form === ITEM_FORM.LShaped || edit?.item.form === ITEM_FORM.LShaped) && (
                  <option value={ITEM_FORM.LShaped}>L-shaped</option>
                )}
                {Object.entries(TABLE_TOP_NAMES).map(([form, label]) => <option key={form} value={form}>{label}</option>)}
              </NativeSelect>
            </label>
          )}

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Size (cm)</legend>
            <div className={cn("grid gap-2", equalSides || (onWall && !hung) ? "grid-cols-2" : "grid-cols-3")}>
              <NumberField label={topForm === ITEM_FORM.Circular ? "Diameter" : equalSides ? "Side length" : "Width"}
                value={draft.width} min={kitchen ? kitchen.columns.length * KITCHEN.minModule : BUILDER.item.min}
                max={kitchen ? Math.min(maxWidth, kitchen.columns.length * KITCHEN.maxModule) : maxWidth}
                onCommit={(width) => {
                  const fitted = kitchen ? fitKitchen(kitchen, width) : null

                  update(fitted ? { width: kitchenWidth(fitted), kitchen: fitted } : equalSides ? { width, depth: width } : { width })
                }} />
              {!equalSides && (!onWall || hung) && (
                <NumberField label={hung ? "Sticks out" : "Depth"} value={draft.depth} min={BUILDER.item.min}
                  max={hung ? BUILDER.maxMountedDepth : BUILDER.item.max} onCommit={(depth) => update({ depth })} />
              )}
              <NumberField label={edit && hanging ? "Drop" : "Height"} value={draft.height} min={BUILDER.item.min} max={maxHeight} onCommit={(height) => update({ height })} />
            </div>
            {kitchen && (
              <p className="text-xs text-muted-foreground" data-kitchen-width-range>
                {kitchenRange(kitchen.columns.length).min}–{kitchenRange(kitchen.columns.length).max} cm with {kitchen.columns.length} modules (each {KITCHEN.minModule}–{KITCHEN.maxModule} cm).
                Changing the starting layout replaces your modules.
              </p>
            )}
            {!edit && hasParts(draft) && <p className="text-xs text-muted-foreground">Its parts (back run, corner leg{draft.form === ITEM_FORM.PShaped ? ", chaise" : ""}) can be resized one by one once it is in the room.</p>}
          </fieldset>

          {kitchen && (
            <>
              <KitchenFields layout={kitchen} color={draft.color} height={draft.height} onChange={(layout) => update({ kitchen: layout, width: kitchenWidth(layout) })} />
              {/* The section's heading reaches 8 px past its box; the padding keeps that inside the page. */}
              <div className="px-2">
                <WorktopFields worktop={draft.worktop ?? null} known={WORKTOP_SPOT.Wall} tileDefault={backsplashTilePattern(plan.finish.fittings)} onChange={(worktop) => update({ worktop })} />
              </div>
            </>
          )}

          {edit && <EditObjectFields plan={plan} item={draft} worktopSpot={object?.worktop} onChange={update} />}
        </div>
      </div>
    </ScreenLayout>
  )
}

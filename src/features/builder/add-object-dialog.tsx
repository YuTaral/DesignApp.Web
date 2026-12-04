import { useMemo, useState } from "react"
import { ArrowLeftIcon, ChevronDownIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { BUILDER, ITEM_FORM, ITEM_SHAPE, MESSAGES, SWATCHES } from "@/lib/constants"
import { withArticle } from "@/lib/utils"
import type { CatalogObject, Plan, PlanItem } from "./api"
import { hasParts, inVariation, isDoorway, isMountedShape, isWallShape, itemOf, placeItem, toVariation, useBuilderStore, withParts } from "./builder-store"
import { CoveringFields } from "./covering-fields"
import { catalogDesigns } from "./catalog-designs"
import { DecorationChoice } from "./decoration-choice"
import { EditObjectFields } from "./edit-object-fields"
import { ColorChoice, NumberField } from "./fields"
import { isCeilingLight } from "./lights"
import { pickedMaterial } from "./materials"
import { ObjectPreviewView } from "./object-preview-view"
import { ObjectStyleChoice, productSelectClass } from "./object-style"
import { nearestWall, wallLength, wallName, wallPoint } from "./room-outline"
import { hasCustomTableTop, hasEqualTableSides, hasTableTop, TABLE_TOP_NAMES, tableDisplayLabel, tableTopForm, type TableTopForm } from "./table-top"

type EditSource = { item: PlanItem; variantIndex: number; onSave: (item: PlanItem) => void }

/** Opens the shared 3D product dialog for a catalog addition or an edit of an existing plan item. */
export function AddObjectDialog({ plan, object, wall, edit, loading = false, onClose, returnFocus }: {
  plan: Plan
  object: CatalogObject | null
  wall: number | null
  edit?: EditSource
  loading?: boolean
  onClose: () => void
  returnFocus?: () => void
}) {
  return (
    <Dialog open={object !== null || edit !== undefined} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="max-h-[90dvh] scroll-pb-20 grid-cols-1 overflow-y-auto [--dialog-pad:--spacing(3)] sm:max-w-2xl sm:[--dialog-pad:--spacing(6)]"
        data-add-object-dialog
        data-edit-object-dialog={edit ? "" : undefined}
        onOpenAutoFocus={(event) => {
          const field = (event.currentTarget as HTMLElement).querySelector<HTMLElement>("select, input")

          if (field) {
            event.preventDefault()
            field.focus()
          }
        }}
        onCloseAutoFocus={returnFocus ? (event) => {
          event.preventDefault()
          returnFocus()
        } : undefined}
      >
        {loading ? (
          <DialogHeader>
            <DialogTitle>Edit {edit?.item.label}</DialogTitle>
            <DialogDescription>Loading product choices…</DialogDescription>
          </DialogHeader>
        ) : (object || edit) && <AddObjectChoices key={object?.key ?? edit?.item.label} plan={plan} object={object} wall={wall ?? plan.view} edit={edit} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

/** Edits the product in a local draft, shared by the catalog, Other objects, and editing from the plan. */
export function AddObjectChoices({ plan, object, wall, edit, onClose, onBack }: {
  plan: Plan
  object: CatalogObject | null
  wall: number
  edit?: EditSource
  onClose: () => void
  onBack?: () => void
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
  const variant = variants[chosen]
  const onWall = draft.wall != null
  const hung = isMountedShape(draft.shape)
  const hanging = isCeilingLight(draft.shape)
  const table = hasTableTop(draft)
  const topForm = table ? tableTopForm(draft) : draft.form
  const equalSides = hasEqualTableSides(topForm)
  const wallContext = onWall && (draft.shape === ITEM_SHAPE.Window || isDoorway(draft.shape))
  const previewItem = useMemo(() => wallContext ? placeItem(plan, draft, !edit) : draft, [plan, draft, wallContext, edit])
  const decorations = draft.decorations ?? []
  const material = draft.material ?? ""
  const materials = [...new Set([...(object?.materials ?? []), ...(material ? [material] : [])])]
  const displayLabel = tableDisplayLabel(draft)
  const name = displayLabel.charAt(0).toUpperCase() + displayLabel.slice(1)
  const maxWidth = edit && draft.wall != null ? Math.round(wallLength(plan, draft.wall)) : BUILDER.item.max
  const maxHeight = edit && onWall ? Math.round(plan.height * 100) : BUILDER.item.max
  const update = (change: Partial<PlanItem>) => setValue((previous) => ({ ...previous, ...change }))

  const choose = (index: number) => {
    const next = variants[index]
    const change = toVariation(next, plan.height * 100)
    const acceptsDecorations = next.shape !== ITEM_SHAPE.Archway && !isCeilingLight(next.shape)

    setChosen(index)
    setValue((previous) => {
      const currentChoices = catalogDesigns(previous.label, previous.style)
      const nextChoices = catalogDesigns(next.label)
      const style = previous.style && currentChoices?.includes(previous.style) && !nextChoices?.includes(previous.style)
        ? null : previous.style

      if (isWallShape(next.shape)) {
        const place = previous.wall != null ? { wall: previous.wall, along: previous.x }
          : edit ? nearestWall(plan, previous.x, previous.y) : { wall, along: wallLength(plan, wall) / 2 }
        const elevation = isDoorway(next.shape) ? 0
          : edit && previous.wall != null && !isDoorway(previous.shape) ? previous.elevation : next.elevation

        return { ...previous, ...change, style, wall: place.wall, x: place.along, y: 0, elevation, rotation: 0,
          covering: next.shape === ITEM_SHAPE.Window ? previous.covering : null, worktop: null,
          decorations: acceptsDecorations ? previous.decorations : [] }
      }

      const point = edit && previous.wall != null ? wallPoint(plan, previous.wall, previous.x) : { x: previous.x, y: previous.y }
      const keepTop = hasCustomTableTop(previous.form) && hasTableTop(next)
      const side = Math.max(next.width, next.depth)
      const tableChange = keepTop ? { shape: ITEM_SHAPE.Table, form: previous.form,
        ...(hasEqualTableSides(previous.form) ? { width: side, depth: side } : {}) } : {}

      return { ...previous, ...change, ...tableChange, ...point, style, wall: null, elevation: 0, covering: null,
        worktop: next.shape === ITEM_SHAPE.Box ? previous.worktop : null, decorations: acceptsDecorations ? previous.decorations : [] }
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
        onWall ? { wall, along: wallLength(plan, wall) / 2 } : undefined, decorations, draft.covering)

      if (onWall) {
        toast.success(MESSAGES.wallItemAdded(variant.label, wallName(plan, wall)))
      }
    }

    onClose()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{edit ? "Edit " + (table ? displayLabel : edit.item.label) : "Add " + withArticle(displayLabel)}</DialogTitle>
        <DialogDescription>{edit ? "Review the preview and save your changes." : "Choose its type, color, material, style, size and decorations."}</DialogDescription>
      </DialogHeader>

      <ObjectPreviewView plan={plan} item={previewItem} wallContext={wallContext} replaced={edit?.item} />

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
            Type
            <select aria-label="Type" className={productSelectClass} value={variant.key} onChange={(event) => choose(event.target.selectedIndex)}>
              {variants.map((v) => (
                <option key={v.key} value={v.key} data-object-type={v.key}>
                  {v.name} · {v.width} × {isWallShape(v.shape) ? v.height : v.depth} cm
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="grid gap-1 text-sm font-medium">
          Material
          {object ? (
            <select className={productSelectClass} aria-label="Material" value={material} onChange={(event) => update(pickedMaterial(event.target.value))}>
              <option value="">None</option>
              {materials.map((made) => <option key={made} value={made}>{made}</option>)}
            </select>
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
          <select aria-label="Tabletop shape" className={productSelectClass} value={topForm}
            onChange={(event) => {
              const form = event.target.value as TableTopForm | typeof ITEM_FORM.LShaped
              const side = Math.max(draft.width, draft.depth)

              update({ shape: ITEM_SHAPE.Table, form, parts: null, ...(hasEqualTableSides(form) ? { width: side, depth: side } : {}) })
            }}>
            {(hasParts(draft) || variant?.form === ITEM_FORM.LShaped || edit?.item.form === ITEM_FORM.LShaped) && (
              <option value={ITEM_FORM.LShaped}>L-shaped</option>
            )}
            {Object.entries(TABLE_TOP_NAMES).map(([form, label]) => <option key={form} value={form}>{label}</option>)}
          </select>
        </label>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Size (cm)</legend>
        <div className={cn("grid gap-2", equalSides || (onWall && !hung) ? "grid-cols-2" : "grid-cols-3")}>
          <NumberField label={topForm === ITEM_FORM.Circular ? "Diameter" : equalSides ? "Side length" : "Width"}
            value={draft.width} min={BUILDER.item.min} max={maxWidth} onCommit={(width) => update(equalSides ? { width, depth: width } : { width })} />
          {!equalSides && (!onWall || hung) && (
            <NumberField label={hung ? "Sticks out" : "Depth"} value={draft.depth} min={BUILDER.item.min}
              max={hung ? BUILDER.maxMountedDepth : BUILDER.item.max} onCommit={(depth) => update({ depth })} />
          )}
          <NumberField label={edit && hanging ? "Drop" : "Height"} value={draft.height} min={BUILDER.item.min} max={maxHeight} onCommit={(height) => update({ height })} />
        </div>
        {!edit && hasParts(draft) && <p className="text-xs text-muted-foreground">Its parts (back run, corner leg{draft.form === ITEM_FORM.PShaped ? ", chaise" : ""}) can be resized one by one once it is in the room.</p>}
      </fieldset>

      {!hanging && draft.shape !== ITEM_SHAPE.Archway && (
        <details className="group rounded-xl border px-3 py-2">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <span>Decorations{decorations.length > 0 && " (" + decorations.length + ")"}</span>
            <ChevronDownIcon className="size-4 shrink-0 -rotate-90 text-muted-foreground transition-transform group-open:rotate-0 motion-reduce:transition-none" aria-hidden />
          </summary>
          <div className="pt-2">
            <DecorationChoice suggestions={object?.decorations ?? []} value={decorations} onChange={(items) => update({ decorations: items })} titled={false} />
          </div>
        </details>
      )}

      {edit && <EditObjectFields plan={plan} item={draft} worktopSpot={object?.worktop} onChange={update} />}

      <DialogFooter pinned>
        {onBack ? (
          <Button variant="outline" onClick={onBack} data-add-back>
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Button>
        ) : (
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        )}
        {edit ? (
          <Button once disabled={!draft.label.trim()} onClick={confirm} data-save-object>Save changes</Button>
        ) : (
          <Button className="h-auto min-h-9 whitespace-normal" once onClick={confirm} data-add-object>
            <PlusIcon data-icon="inline-start" />
            Add {name}
          </Button>
        )}
      </DialogFooter>
    </>
  )
}

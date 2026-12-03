import { useMemo, useState } from "react"
import { ArrowLeftIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BUILDER, ITEM_FORM, ITEM_SHAPE, MESSAGES, SWATCHES, type ObjectStyle } from "@/lib/constants"
import { withArticle } from "@/lib/utils"
import type { CatalogObject, Plan, PlanItem } from "./api"
import { hasParts, inVariation, isMountedShape, isWallShape, itemOf, useBuilderStore, withParts } from "./builder-store"
import { DecorationChoice } from "./decoration-choice"
import { ObjectStyleChoice, productSelectClass } from "./object-style"
import { isCeilingLight } from "./lights"
import { ObjectPreviewView } from "./object-preview-view"
import { pickedMaterial } from "./materials"
import { wallLength, wallName } from "./room-outline"
import { ColorChoice, NumberField } from "./fields"

/**
 * Asked when the user clicks an object in the catalog: the object in 3D in the middle (turned all the way round by
 * dragging, and redrawn as the choices change), which type of it (its variations with their sizes),
 * its color, style, material, size and its decorations (its five most popular, or the user's own), then "Add to room"
 * puts it in the middle of the room (a window, door or hung thing in the middle of the wall shown), selected.
 * @param props.plan - The room being built.
 * @param props.object - The catalog object; the dialog is closed while it is null.
 * @param props.wall - The wall shown in the Wall tab, where a window, door or hung thing goes (the wall the photo looks
 *   at when there is none).
 * @param props.onClose - Closes the dialog.
 */
export function AddObjectDialog({ plan, object, wall, onClose }: { plan: Plan; object: CatalogObject | null; wall: number | null; onClose: () => void }) {
  return (
    <Dialog open={object !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="max-h-[90dvh] grid-cols-1 overflow-y-auto p-3 sm:max-w-2xl sm:p-6"
        data-add-object-dialog
        onOpenAutoFocus={(event) => {
          // Focus the chosen type rather than the first button, so only the choice looks picked.
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).querySelector<HTMLElement>("select")?.focus()
        }}
      >
        {object && <AddObjectChoices key={object.key} plan={plan} object={object} wall={wall ?? plan.view} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

/**
 * A dialog's choices for one catalog object, then "Add" puts it in; they start from its first type and its usual color
 * and material. Shown by {@link AddObjectDialog}, and inside the Other dialog after picking an object there.
 * @param props.plan - The room being built.
 * @param props.object - The catalog object.
 * @param props.wall - The wall a window, door or hung thing goes on.
 * @param props.onClose - Closes the dialog (after adding, or on Cancel).
 * @param props.onBack - Goes back to where the object was picked; given, it takes Cancel's place.
 */
export function AddObjectChoices({
  plan,
  object,
  wall,
  onClose,
  onBack,
}: {
  plan: Plan
  object: CatalogObject
  wall: number
  onClose: () => void
  onBack?: () => void
}) {
  const add = useBuilderStore((state) => state.add)
  const variants = object.variants
  const [chosen, setChosen] = useState(0)
  const [color, setColor] = useState(object.color)
  const [material, setMaterial] = useState(object.material ?? "")
  const [style, setStyle] = useState<ObjectStyle | null>(null)
  const [decorations, setDecorations] = useState<string[]>([])
  const [size, setSize] = useState({ width: variants[0].width, depth: variants[0].depth, height: variants[0].height })
  const variant = variants[chosen]
  // The object as chosen so far, as it will go into the room, for the 3D preview.
  const draft = useMemo<PlanItem>(() => {
    const chosenObject = { ...inVariation(object, variant), color, material, style, ...size }

    return withParts({ ...itemOf(chosenObject, plan, decorations), x: 0, y: 0, wall: isWallShape(variant.shape) ? wall : null, elevation: variant.elevation ?? 0 })
  }, [object, variant, color, material, style, decorations, size, plan, wall])
  const onWall = isWallShape(variant.shape)
  const hung = isMountedShape(variant.shape)
  const name = variant.label.charAt(0).toUpperCase() + variant.label.slice(1)

  const choose = (index: number) => {
    setChosen(index)
    setSize({ width: variants[index].width, depth: variants[index].depth, height: variants[index].height })
  }

  const confirm = () => {
    add({ ...inVariation(object, variant), color, material, style, ...size }, onWall ? { wall, along: wallLength(plan, wall) / 2 } : undefined, decorations)

    if (onWall) {
      toast.success(MESSAGES.wallItemAdded(variant.label, wallName(plan, wall)))
    }

    onClose()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add {withArticle(variant.label)}</DialogTitle>
        <DialogDescription>Choose its type, color, material, style, size and decorations. You can change all of them later, and move it on the plan.</DialogDescription>
      </DialogHeader>

      <ObjectPreviewView plan={plan} item={draft} />

      <div className="grid gap-3 sm:grid-cols-3">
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
        <label className="grid gap-1 text-sm font-medium">
          Material
          <select
            className={productSelectClass}
            aria-label="Material"
            value={material}
            onChange={(event) => {
              const change = pickedMaterial(event.target.value)

              setMaterial(change.material)
              setColor(change.color ?? color)
            }}
          >
            <option value="">None</option>
            {object.materials.map((made) => <option key={made} value={made}>{made}</option>)}
          </select>
        </label>
        <ObjectStyleChoice shape={variant.shape} label={variant.label} value={style} onPick={setStyle} />
      </div>

      <ColorChoice compact label="Color" value={color} colors={onWall && !hung ? BUILDER.frameColors : SWATCHES} onPick={setColor} />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Size (cm)</legend>
        <div className={cn("grid gap-2", onWall && !hung ? "grid-cols-2" : "grid-cols-3")}>
          <NumberField label="Width" value={size.width} min={BUILDER.item.min} max={BUILDER.item.max} onCommit={(width) => setSize({ ...size, width })} />
          {(!onWall || hung) && (
            <NumberField
              label={hung ? "Sticks out" : "Depth"}
              value={size.depth}
              min={BUILDER.item.min}
              max={hung ? BUILDER.maxMountedDepth : BUILDER.item.max}
              onCommit={(depth) => setSize({ ...size, depth })}
            />
          )}
          <NumberField label="Height" value={size.height} min={BUILDER.item.min} max={BUILDER.item.max} onCommit={(height) => setSize({ ...size, height })} />
        </div>
        {hasParts(variant) && <p className="text-xs text-muted-foreground">Its parts (back run, corner leg{variant.form === ITEM_FORM.PShaped ? ", chaise" : ""}) can be resized one by one once it is in the room.</p>}
      </fieldset>

      {!isCeilingLight(variant.shape) && variant.shape !== ITEM_SHAPE.Archway && (
        <details className="rounded-lg border px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">Decorations{decorations.length > 0 && ` (${decorations.length})`}</summary>
          <div className="pt-2">
            <DecorationChoice suggestions={object.decorations ?? []} value={decorations} onChange={setDecorations} titled={false} />
          </div>
        </details>
      )}

      <DialogFooter className="gap-2">
        {onBack ? (
          <Button variant="outline" onClick={onBack} data-add-back>
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Button>
        ) : (
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        )}
        <Button className="h-auto min-h-9 whitespace-normal" once onClick={confirm} data-add-object>
          <PlusIcon data-icon="inline-start" />
          Add {name}
        </Button>
      </DialogFooter>
    </>
  )
}

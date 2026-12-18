import { useMemo, useRef, useState } from "react"
import { PlusIcon, Undo2Icon } from "lucide-react"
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
import { DecorationChoices } from "./decoration-choices"
import { EditObjectFields } from "./edit-object-fields"
import { ColorChoice, NumberField } from "./fields"
import { stairPalette } from "../room/stairs"
import { defaultKitchen, fitKitchen, kitchenRange, kitchenWidth } from "../room/kitchen"
import { EditorSteps } from "@/components/editor-steps"
import { PhotoInstructions } from "./photo-instructions"
import { useKitchenUndo } from "./use-kitchen-undo"
import { BacksplashHeight, KitchenFields } from "./kitchen-fields"
import { isCeilingLight } from "../room/lights"
import { pickedMaterial } from "../room/materials"
import { ObjectPreviewView } from "./object-preview-view"
import { ObjectStyleChoice } from "../catalog/object-style"
import { nearestWall, wallLength, wallName, wallPoint } from "../room/room-outline"
import { hasCustomTableTop, hasEqualTableSides, hasTableTop, TABLE_TOP_NAMES, tableDisplayLabel, tableTopForm, type TableTopForm } from "../room/table-top"
import { backsplashTilePattern } from "../room/tile-pattern"
import { WorktopFields } from "./worktop-fields"
import { t, tn } from "@/lib/i18n"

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
  const [step, setStep] = useState(0)
  const nameInput = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState(edit?.item.photoInstructions ?? "")
  const [pickedModules, setPickedModules] = useState<number[]>([0])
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
  const { remember, undo, canUndo } = useKitchenUndo({ value, chosen, pickedModules }, (previous) => {
    setValue(previous.value)
    setChosen(previous.chosen)
    setPickedModules(previous.pickedModules)
  }, !!kitchen)
  const variant = variants[chosen]
  const onWall = draft.wall != null
  const largePreview = !!kitchen || onWall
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
  const shown = tn(displayLabel)
  const name = shown.charAt(0).toUpperCase() + shown.slice(1)
  const maxWidth = edit && draft.wall != null ? Math.round(wallLength(plan, draft.wall)) : BUILDER.item.max
  const maxHeight = edit && onWall ? Math.round(plan.height * 100) : BUILDER.item.max
  const update = (change: Partial<PlanItem>) => {
    if (kitchen && Object.entries(change).every(([key, next]) => JSON.stringify(value[key as keyof PlanItem]) === JSON.stringify(next))) {
      return
    }

    remember()
    setValue((previous) => ({ ...previous, ...change }))
  }

  /** Both the 3D preview and the keyboard-accessible module strip update the same selection. */
  const pickModule = (index: number, toggle: boolean) => setPickedModules((picked) => !toggle ? [index]
    : picked.includes(index) ? picked.filter((at) => at !== index) : [...picked, index])

  const pickInPreview = (index: number, toggle: boolean) => {
    setStep(1)
    pickModule(index, toggle)
  }

  const choose = (index: number) => {
    const next = variants[index]
    // A fitted kitchen's run starts again with the modules of the length chosen.
    const change = { ...toVariation(next, plan.height * 100), ...(object?.key === KITCHEN.catalogKey ? { kitchen: defaultKitchen(next.width) } : {}) }
    const decorated = acceptsDecorations(next.shape)

    remember()
    setChosen(index)
    setPickedModules([0])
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
          covering: next.shape === ITEM_SHAPE.Window ? previous.covering : null, worktop: null, stairs: null,
          decorations: decorated ? previous.decorations : [] }
      }

      const point = edit && previous.wall != null ? wallPoint(plan, previous.wall, previous.x) : { x: previous.x, y: previous.y }
      const keepTop = hasCustomTableTop(previous.form) && hasTableTop(next)
      const side = Math.max(next.width, next.depth)
      const tableChange = keepTop ? { shape: ITEM_SHAPE.Table, form: previous.form,
        ...(hasEqualTableSides(previous.form) ? { width: side, depth: side } : {}) } : {}

      return { ...kept, ...change, ...tableChange, ...point, style, wall: null, elevation: 0, covering: null,
        stairs: next.shape === ITEM_SHAPE.Staircase ? previous.stairs : null, worktop: next.shape === ITEM_SHAPE.Box ? previous.worktop : null, decorations: decorated ? previous.decorations : [] }
    })
  }

  const confirm = () => {
    if (edit) {
      // Save is available on every step. Reveal the required field before moving focus to it.
      if (!draft.label.trim()) {
        setStep(0)
        requestAnimationFrame(() => {
          nameInput.current?.scrollIntoView({ block: "center" })
          nameInput.current?.focus({ preventScroll: true })
        })

        return
      }

      if (value !== edit.item || note.trim() !== (edit.item.photoInstructions ?? "")) {
        edit.onSave({ ...draft, photoInstructions: note.trim() || null, label: draft.label.trim(), material: draft.material?.trim() })
      }
    } else if (object && variant) {
      const { color, shape, form, style, width, depth, height } = draft

      add({ ...inVariation(object, variant), color, material, shape, form, style, width, depth, height },
        onWall ? { wall, along: wallLength(plan, wall) / 2 } : undefined, draft.covering,
        { photoInstructions: note.trim() || null, decorations: draft.decorations ?? [], stairs: draft.stairs, ...(draft.kitchen ? { kitchen: draft.kitchen, worktop: draft.worktop } : {}) })

      if (onWall) {
        toast.success(MESSAGES.wallItemAdded(tn(variant.label), wallName(plan, wall)))
      }
    }

    onClose()
  }

  const settings = (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {variant && (
          <label className="grid gap-1 text-sm font-medium">
            {kitchen ? t("builder.startingLayout") : t("builder.type")}
            <NativeSelect aria-label={t("builder.type")} title={kitchen ? t("builder.pickingReplaces") : undefined} value={variant.key} onChange={(event) => choose(event.target.selectedIndex)}>
              {variants.map((v) => (
                <option key={v.key} value={v.key} data-object-type={v.key}>
                  {tn(v.name)} · {v.width} × {isWallShape(v.shape) ? v.height : v.depth} {t("unit.cm")}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        <label className="grid gap-1 text-sm font-medium">
          {t("builder.material")}
          {object ? (
            <NativeSelect aria-label={t("builder.material")} value={material} onChange={(event) => update(pickedMaterial(event.target.value))}>
              <option value="">{t("builder.none")}</option>
              {materials.map((made) => <option key={made} value={made}>{tn(made)}</option>)}
            </NativeSelect>
          ) : (
            <Input aria-label={t("builder.material")} value={material} maxLength={BUILDER.materialLength} onChange={(event) => update({ material: event.target.value })} />
          )}
        </label>
        <ObjectStyleChoice shape={draft.shape} label={variant?.label ?? draft.label} value={draft.style} onPick={(style) => update({ style })} />
      </div>

      <ColorChoice compact label={draft.shape === ITEM_SHAPE.Staircase ? t("builder.stairStructure") : t("builder.color")} value={draft.color} colors={onWall && !hung ? BUILDER.frameColors : SWATCHES} onPick={(color) => update({ color })} />
      {draft.shape === ITEM_SHAPE.Staircase && (
        <>
          <ColorChoice compact label={t("builder.stairSteps")} value={stairPalette(draft).step} colors={SWATCHES} onPick={(step) => update({ stairs: { ...stairPalette(draft), step } })} />
          <ColorChoice compact label={t("builder.stairRisers")} value={stairPalette(draft).riser} colors={SWATCHES} onPick={(riser) => update({ stairs: { ...stairPalette(draft), riser } })} />
        </>
      )}

      {table && (
        <label className="grid gap-1 text-sm font-medium">
          {t("builder.tabletopShape")}
          <NativeSelect aria-label={t("builder.tabletopShape")} value={topForm}
            onChange={(event) => {
              const form = event.target.value as TableTopForm | typeof ITEM_FORM.LShaped
              const side = Math.max(draft.width, draft.depth)

              update({ shape: ITEM_SHAPE.Table, form, parts: null, ...(hasEqualTableSides(form) ? { width: side, depth: side } : {}) })
            }}>
            {(hasParts(draft) || variant?.form === ITEM_FORM.LShaped || edit?.item.form === ITEM_FORM.LShaped) && (
              <option value={ITEM_FORM.LShaped}>{t("builder.lShaped")}</option>
            )}
            {Object.entries(TABLE_TOP_NAMES).map(([form, label]) => <option key={form} value={form}>{label}</option>)}
          </NativeSelect>
        </label>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("builder.sizeCm")}</legend>
        <div className={cn("grid gap-2", equalSides || (onWall && !hung) ? "grid-cols-2" : kitchen ? "grid-cols-2 min-[380px]:grid-cols-3" : "grid-cols-3")}>
          <NumberField label={topForm === ITEM_FORM.Circular ? t("builder.diameter") : equalSides ? t("builder.sideLength") : t("builder.width")}
            value={draft.width} min={kitchen ? kitchen.columns.length * KITCHEN.minModule : BUILDER.item.min}
            max={kitchen ? Math.min(maxWidth, kitchen.columns.length * KITCHEN.maxModule) : maxWidth}
            onCommit={(width) => {
              const fitted = kitchen ? fitKitchen(kitchen, width) : null

              update(fitted ? { width: kitchenWidth(fitted), kitchen: fitted } : equalSides ? { width, depth: width } : { width })
            }} />
          {!equalSides && (!onWall || hung) && (
            <NumberField label={hung ? t("summary.sticksOut") : t("builder.depth")} value={draft.depth} min={BUILDER.item.min}
              max={hung ? BUILDER.maxMountedDepth : BUILDER.item.max} onCommit={(depth) => update({ depth })} />
          )}
          <NumberField label={edit && hanging ? t("summary.drop") : t("builder.height")} value={draft.height} min={BUILDER.item.min} max={maxHeight} onCommit={(height) => update({ height })} />
        </div>
        {kitchen && (
          <p className="text-xs text-muted-foreground" data-kitchen-width-range>
            {t("builder.kitchenWidthRange", { min: kitchenRange(kitchen.columns.length).min, max: kitchenRange(kitchen.columns.length).max, count: kitchen.columns.length, minModule: KITCHEN.minModule, maxModule: KITCHEN.maxModule })}
            {" "}{t("builder.changingReplaces")}
          </p>
        )}
        {!edit && hasParts(draft) && <p className="text-xs text-muted-foreground">{t(draft.form === ITEM_FORM.PShaped ? "builder.partsResizeP" : "builder.partsResize")}</p>}
      </fieldset>
    </>
  )

  const steps = [
    {
      title: kitchen ? t("builder.stepLayout") : t("builder.design"),
      body: (
        <>
          {edit && (
            <label className="grid gap-1 text-sm font-medium">
              {t("builder.name")}
              <Input ref={nameInput} aria-label={t("builder.name")} required aria-invalid={!draft.label.trim()} value={draft.label} maxLength={BUILDER.labelLength} onChange={(event) => update({ label: event.target.value })} />
              {!draft.label.trim() && <span role="alert" className="text-sm text-destructive">{t("builder.enterAProductName")}</span>}
            </label>
          )}
          {settings}
          {edit && <EditObjectFields plan={plan} item={draft} worktopSpot={object?.worktop} onChange={update} />}
        </>
      ),
    },
  ]

  if (kitchen) {
    steps.push({
      title: t("builder.stepUnits"),
      body: (
        <KitchenFields layout={kitchen} color={draft.color} height={draft.height} maxWidth={maxWidth}
          selected={pickedModules} onPick={pickModule} onSelect={setPickedModules}
          onChange={(layout) => update({ kitchen: layout, width: kitchenWidth(layout) })} />
      ),
    })
  } else if (draft.shape === ITEM_SHAPE.Window) {
    steps.push({
      title: t("builder.stepCurtains"),
      body: (
        <fieldset className="min-w-0 space-y-2 rounded-xl border px-3 py-2">
          <legend className="px-1 text-sm font-medium">{t("builder.curtainsAmpBlinds")}</legend>
          <CoveringFields covering={draft.covering ?? null} onChange={(covering) => update({ covering })} />
        </fieldset>
      ),
    })
  }

  steps.push({
    title: kitchen ? t("builder.stepFinishes") : t("builder.details"),
    body: (
      <>
        {kitchen && (
          <WorktopFields worktop={draft.worktop ?? null} known={WORKTOP_SPOT.Wall} tileDefault={backsplashTilePattern(plan.finish.fittings)}
            backsplashHeight={<BacksplashHeight layout={kitchen} onChange={(layout) => update({ kitchen: layout })} />}
            onChange={(worktop) => update({ worktop })} />
        )}
        {acceptsDecorations(draft.shape) && (
          <DecorationChoices options={object?.decorations ?? object?.dressing} original={edit?.item.decorations} selected={draft.decorations}
            onChange={(decorations) => update({ decorations })} />
        )}
        <PhotoInstructions value={note} onChange={setNote} />
      </>
    ),
  })

  const title = edit ? t("builder.editLabel", { label: tn(table ? displayLabel : edit.item.label) }) : t("builder.addLabel", { label: withArticle(tn(displayLabel)) })
  const actions = (
    <>
      {kitchen && (
        <Button type="button" className="mr-auto shrink-0" variant="ghost" disabled={!canUndo} aria-label={t("builder.undo")} title={t("builder.undoCtrlZ")} onClick={undo} data-kitchen-undo>
          <Undo2Icon /><span className="hidden sm:inline">{t("builder.undo")}</span>
        </Button>
      )}
      <Button variant="outline" onClick={onClose} data-add-cancel>{t("builder.cancel")}</Button>
      {edit ? (
        <Button once onClick={confirm} data-save-object>{kitchen ? <><span className="sm:hidden">{t("builder.save")}</span><span className="hidden sm:inline">{t("builder.saveChanges")}</span></> : t("builder.saveChanges")}</Button>
      ) : (
        <Button className="h-auto min-h-9 min-w-0 shrink whitespace-normal" once onClick={confirm} data-add-object>
          <PlusIcon data-icon="inline-start" />
          {kitchen ? <><span className="sm:hidden">{t("builder.add")}</span><span className="hidden sm:inline">{t("builder.addLabel", { label: name })}</span></> : <>{t("builder.addLabel", { label: name })}</>}
        </Button>
      )}
    </>
  )

  return (
    <ScreenLayout
      className={cn("[overflow-anchor:none]", largePreview && "max-w-screen-2xl")}
      title={title}
      description={edit ? t("builder.reviewPreview") : t("builder.chooseItsType")}
      actions={actions}
      data-add-object-dialog
      data-edit-object-dialog={edit ? "" : undefined}
    >
      <div className={cn("grid grid-cols-1 gap-6 lg:items-start", largePreview ? "lg:grid-cols-[minmax(0,1.5fr)_minmax(26rem,1fr)]" : "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]")}>
        <div className={cn("lg:sticky lg:top-4", largePreview && "-mx-2 sm:mx-0")}>
          <ObjectPreviewView plan={plan} item={previewItem} wallContext={wallContext} replaced={edit?.item}
            kitchenPicking={kitchen ? { selected: pickedModules, onPick: pickInPreview, onClear: () => setPickedModules([]) } : undefined} />
        </div>
        <EditorSteps label={t("builder.productSettings")} steps={steps} active={step} onStep={setStep} />
      </div>
    </ScreenLayout>
  )
}

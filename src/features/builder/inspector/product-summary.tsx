import type { ReactNode } from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BACKSPLASH, BACKSPLASH_NAMES, COVERING_KIND_NAMES, CURTAIN_LENGTH_NAMES, CURTAIN_STYLE, CURTAIN_STYLE_NAMES, ITEM_FORM, ITEM_SHAPE, SHEEN_NAMES, TILE_PATTERN_NAMES } from "@/lib/constants"
import { useCatalog } from "../api"
import type { Plan } from "../types"
import { isMountedShape, partsOf, useBuilderStore, variationOf } from "../room/builder-store"
import { CeilingLightList } from "./ceiling-lights"
import { isCurtains } from "../room/covering"
import { EditSelectedObject } from "./edit-selected-object"
import { kitchenSummary } from "../room/kitchen"
import { givesLight, isCeilingLight, isLightOn } from "../room/lights"
import { objectStyleName } from "../catalog/catalog-designs"
import { PanelSection } from "./panel-section"
import { wallName } from "../room/room-outline"
import { backsplashTilePattern } from "../room/tile-pattern"
import { hasTableTop, tableDisplayLabel, tableTopName } from "../room/table-top"

/** Shows the selected product's saved choices and keeps plan actions available. */
export function ProductSummary({ plan, index }: { plan: Plan; index: number }) {
  const remove = useBuilderStore((state) => state.remove)
  const addZone = useBuilderStore((state) => state.addZone)
  const item = plan.items[index]
  const catalog = useCatalog(plan.roomType).data ?? []
  const found = variationOf(catalog, item)
  const wall = item.wall
  const mounted = isMountedShape(item.shape)
  const window = item.shape === ITEM_SHAPE.Window
  const hanging = isCeilingLight(item.shape)
  const worktop = item.worktop
  const covering = item.covering
  const parts = partsOf(item)
  const rows: { name: string; value: ReactNode }[] = [
    { name: "Type", value: found?.object.variants[found.index].name ?? item.label },
    ...(hasTableTop(item) ? [{ name: "Tabletop shape", value: tableTopName(item) }] : []),
    { name: "Style", value: item.style ? objectStyleName(item.label, item.style) : "Catalog original" },
    { name: "Color", value: <ColorValue color={item.color} /> },
    { name: "Material", value: item.material || "None" },
    { name: "Sheen", value: item.sheen ? SHEEN_NAMES[item.sheen] : "Any" },
    { name: "Width", value: item.width + " cm" },
  ]

  if (wall == null || mounted) {
    rows.push({ name: mounted ? "Sticks out" : "Depth", value: item.depth + " cm" })
  }
  rows.push({ name: hanging ? "Drop" : "Height", value: item.height + " cm" })
  if (wall == null) {
    rows.push({ name: "Rotation", value: item.rotation + "°" })
  } else {
    rows.push({ name: "Wall", value: wallName(plan, wall) }, { name: "From left corner", value: Math.round(item.x - item.width / 2) + " cm" })
    if (mounted || window) {
      rows.push({ name: "Above the floor", value: item.elevation + " cm" })
    }
  }
  if (parts) {
    rows.push({ name: "Corner leg", value: (parts.legLeft ? "Left" : "Right") + " · " + parts.legWidth + " cm" },
      { name: "Back run depth", value: parts.runDepth + " cm" })
    if (item.form === ITEM_FORM.PShaped) {
      rows.push({ name: "Chaise", value: parts.chaiseWidth + " × " + parts.chaiseDepth + " cm" })
    }
  }
  if (window) {
    rows.push({ name: "Curtains & blinds", value: covering ? COVERING_KIND_NAMES[covering.kind] : "None" })
    if (covering) {
      rows.push({ name: "Fabric", value: covering.fabric || "None" }, { name: "Covering color", value: <ColorValue color={covering.color} /> })
      if (isCurtains(covering.kind)) {
        rows.push({ name: "Curtain style", value: CURTAIN_STYLE_NAMES[covering.style ?? CURTAIN_STYLE.RodPocket] },
          { name: "Curtain length", value: CURTAIN_LENGTH_NAMES[covering.length] })
      }
    }
  }
  if (givesLight(item)) {
    const on = isLightOn(item, plan.finish.timeOfDay) ? "On" : "Off"

    rows.push({ name: "Light", value: item.lit == null ? on + " · follows time of day" : on })
  }
  if (item.kitchen) {
    rows.push({ name: "Modules", value: kitchenSummary(item.kitchen) })
  }
  if (worktop || found?.object.worktop) {
    rows.push({ name: "Worktop", value: worktop?.material ?? "None" })
    if (worktop) {
      rows.push({ name: "Worktop color", value: <ColorValue color={worktop.color} /> },
        { name: "Backsplash", value: BACKSPLASH_NAMES[worktop.backsplash] })
      if (worktop.backsplash === BACKSPLASH.Tiles) {
        rows.push({ name: "Backsplash tile shape", value: TILE_PATTERN_NAMES[backsplashTilePattern(plan.finish.fittings, worktop)].name })
      }
      if (worktop.backsplash === BACKSPLASH.Tiles || worktop.backsplash === BACKSPLASH.Glass) {
        rows.push({ name: "Backsplash color", value: <ColorValue color={worktop.backsplashColor} /> })
      }
    }
  }
  if (!hanging && item.shape !== ITEM_SHAPE.Archway) {
    rows.push({ name: "Decorations", value: item.decorations?.join(", ") || "None" })
  }

  if (item.photoInstructions) {
    rows.push({ name: "Photo instructions", value: <span className="wrap-anywhere">{item.photoInstructions}</span> })
  }

  return (
    <div className="space-y-5" data-inspector-item={index} data-inspector-opening={wall != null ? "" : undefined}>
      <header className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 self-center font-sans text-sm font-semibold tracking-normal wrap-anywhere first-letter:uppercase">{tableDisplayLabel(item)}</h2>
        <EditSelectedObject key={plan.id + "/" + index} plan={plan} item={item} />
      </header>
      {hanging && (
        <PanelSection name="settings-ceiling-lights" title="Ceiling lights">
          <CeilingLightList plan={plan} heading={false} />
        </PanelSection>
      )}
      <section aria-label="Product details">
        <dl data-product-summary className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
          {rows.map(({ name, value }) => (
            <div className="contents" key={name}>
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="break-words" data-product-value={name}>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="flex flex-wrap gap-2">
        {wall != null && (
          <Button variant="outline" onClick={() => addZone("wall", wall)} data-add-wall-zone>
            <PlusIcon data-icon="inline-start" />
            Add a wall area
          </Button>
        )}
        <Button variant="outline" onClick={() => remove(index)}>
          <Trash2Icon data-icon="inline-start" />
          Delete
        </Button>
      </div>
    </div>
  )
}

/** Displays both the visible swatch and the saved color value. */
function ColorValue({ color }: { color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block size-3 shrink-0 rounded-sm border" style={{ backgroundColor: color }} aria-hidden />
      {color}
    </span>
  )
}

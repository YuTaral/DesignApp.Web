import type { ReactNode } from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BACKSPLASH, BACKSPLASH_NAMES, COVERING_KIND_NAMES, CURTAIN_LENGTH_NAMES, CURTAIN_STYLE, CURTAIN_STYLE_NAMES, ITEM_FORM, ITEM_SHAPE, SHEEN_NAMES, TILE_PATTERN_NAMES } from "@/lib/constants"
import { stairPalette } from "../room/stairs"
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
import { t, tn } from "@/lib/i18n"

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
    { name: t("summary.type"), value: tn(found?.object.variants[found.index].name ?? item.label) },
    ...(hasTableTop(item) ? [{ name: t("summary.tabletopShape"), value: tableTopName(item) }] : []),
    { name: t("summary.style"), value: item.style ? objectStyleName(item.label, item.style) : t("builder.catalogOriginal") },
    { name: t("summary.color"), value: <ColorValue color={item.color} /> },
    { name: t("summary.material"), value: item.material ? tn(item.material) : t("summary.none") },
    { name: t("summary.sheen"), value: item.sheen ? SHEEN_NAMES[item.sheen] : t("summary.any") },
    { name: t("summary.width"), value: item.width + " " + t("unit.cm") },
  ]

  if (wall == null || mounted) {
    rows.push({ name: mounted ? t("summary.sticksOut") : t("summary.depth"), value: item.depth + " " + t("unit.cm") })
  }
  rows.push({ name: hanging ? t("summary.drop") : t("summary.height"), value: item.height + " " + t("unit.cm") })
  if (wall == null) {
    rows.push({ name: t("summary.rotation"), value: item.rotation + "°" })
  } else {
    rows.push({ name: t("summary.wall"), value: wallName(plan, wall) }, { name: t("summary.fromLeftCorner"), value: Math.round(item.x - item.width / 2) + " " + t("unit.cm") })
    if (mounted || window) {
      rows.push({ name: t("summary.aboveTheFloor"), value: item.elevation + " " + t("unit.cm") })
    }
  }
  if (parts) {
    rows.push({ name: t("summary.cornerLeg"), value: (parts.legLeft ? t("builder.left") : t("builder.right")) + " · " + parts.legWidth + " " + t("unit.cm") },
      { name: t("summary.backRunDepth"), value: parts.runDepth + " " + t("unit.cm") })
    if (item.form === ITEM_FORM.PShaped) {
      rows.push({ name: t("summary.chaise"), value: parts.chaiseWidth + " × " + parts.chaiseDepth + " " + t("unit.cm") })
    }
  }
  if (window) {
    rows.push({ name: t("summary.curtainsBlinds"), value: covering ? COVERING_KIND_NAMES[covering.kind] : t("summary.none") })
    if (covering) {
      rows.push({ name: t("summary.fabric"), value: covering.fabric || t("summary.none") }, { name: t("summary.coveringColor"), value: <ColorValue color={covering.color} /> })
      if (isCurtains(covering.kind)) {
        rows.push({ name: t("summary.curtainStyle"), value: CURTAIN_STYLE_NAMES[covering.style ?? CURTAIN_STYLE.RodPocket] },
          { name: t("summary.curtainLength"), value: CURTAIN_LENGTH_NAMES[covering.length] })
      }
    }
  }
  if (item.shape === ITEM_SHAPE.Staircase) {
    const { step, riser } = stairPalette(item)

    rows.push({ name: t("summary.stairSteps"), value: <ColorValue color={step} /> }, { name: t("summary.stairRisers"), value: <ColorValue color={riser} /> })
  }
  if (givesLight(item)) {
    const on = isLightOn(item, plan.finish.timeOfDay) ? t("summary.on") : t("summary.off")

    rows.push({ name: t("summary.light"), value: item.lit == null ? on + " · " + t("summary.followsTime") : on })
  }
  if (item.kitchen) {
    rows.push({ name: t("summary.modules"), value: kitchenSummary(item.kitchen) })
  }
  if (worktop || found?.object.worktop) {
    rows.push({ name: t("summary.worktop"), value: worktop ? tn(worktop.material) : t("summary.none") })
    if (worktop) {
      rows.push({ name: t("summary.worktopColor"), value: <ColorValue color={worktop.color} /> },
        { name: t("summary.backsplash"), value: BACKSPLASH_NAMES[worktop.backsplash] })
      if (worktop.backsplash === BACKSPLASH.Tiles) {
        rows.push({ name: t("summary.backsplashTileShape"), value: TILE_PATTERN_NAMES[backsplashTilePattern(plan.finish.fittings, worktop)].name })
      }
      if (worktop.backsplash === BACKSPLASH.Tiles || worktop.backsplash === BACKSPLASH.Glass) {
        rows.push({ name: t("summary.backsplashColor"), value: <ColorValue color={worktop.backsplashColor} /> })
      }
    }
  }
  if (!hanging && item.shape !== ITEM_SHAPE.Archway) {
    rows.push({ name: t("summary.decorations"), value: item.decorations?.map(tn).join(", ") || t("summary.none") })
  }

  if (item.photoInstructions) {
    rows.push({ name: t("summary.photoInstructions"), value: <span className="wrap-anywhere">{item.photoInstructions}</span> })
  }

  return (
    <div className="space-y-5" data-inspector-item={index} data-inspector-opening={wall != null ? "" : undefined}>
      <header className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 self-center font-sans text-sm font-semibold tracking-normal wrap-anywhere first-letter:uppercase">{tn(tableDisplayLabel(item))}</h2>
        <EditSelectedObject key={plan.id + "/" + index} plan={plan} item={item} />
      </header>
      {hanging && (
        <PanelSection name="settings-ceiling-lights" title={t("builder.ceilingLights")}>
          <CeilingLightList plan={plan} heading={false} />
        </PanelSection>
      )}
      <section aria-label={t("builder.productDetails")}>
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

/** Displays both the visible swatch and the saved color value. */
function ColorValue({ color }: { color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block size-3 shrink-0 rounded-sm border" style={{ backgroundColor: color }} aria-hidden />
      {color}
    </span>
  )
}

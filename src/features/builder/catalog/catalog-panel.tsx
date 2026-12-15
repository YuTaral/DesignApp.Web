import { useState } from "react"

import { Button } from "@/components/ui/button"
import { BUILDER, MESSAGES, ROOM_TYPE_NAMES } from "@/lib/constants"
import { useCatalog } from "../api"
import type { CatalogObject, Plan } from "../types"
import { useProductSession } from "@/features/products/product-session"
import { isMountedShape, isOpeningShape, isWallShape } from "../room/builder-store"
import { isCeilingLight } from "../room/lights"
import { matchesSearch } from "./catalog-search"
import { SearchField } from "../inspector/fields"
import { UploadProductButton } from "@/features/products/upload-product-button"
import { ObjectList } from "../inspector/object-list"
import { OtherObjects } from "./other-objects"
import { PanelSection } from "../inspector/panel-section"
import { t } from "@/lib/i18n"

/**
 * The objects to add, found by the search at the top and listed A to Z by name, in sections the user can collapse (remembered in this browser):
 * on the plan, the room type's most common objects and the ceiling lights (on the Ceiling and 3D tabs, the ceiling lights
 * only: the room's objects are placed on the plan); in the Wall tab, where windows, doors and hung things are
 * placed (on the wall it shows), the windows and doors and the things to hang. Each list shows all of the room type's
 * objects of its kind. Clicking one opens a dialog to choose its type,
 * color and size; dragging one puts its usual type where it is let go. Then "Other": every room type's objects in a
 * dialog with search, and describing an object for the AI.
 * @param props.plan - The room being built.
 * @param props.wall - The wall shown in the Wall tab, or null while another tab is open.
 * @param props.roomObjects - Whether the room's objects are listed (false on the Ceiling and 3D tabs).
 */
export function CatalogPanel({ plan, wall, roomObjects = true }: { plan: Plan; wall: number | null; roomObjects?: boolean }) {
  const catalog = useCatalog(plan.roomType)
  const [query, setQuery] = useState("")
  const full = plan.items.length >= BUILDER.maxItems
  const choose = (object: CatalogObject) => useProductSession.getState().open({ kind: "object", object, wall: wall ?? plan.view })
  const onWall = wall !== null
  // A to Z by name in every list, whatever the case of the first letter.
  const found = (catalog.data ?? []).filter((o) => matchesSearch(o, query)).sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }))
  const lists = !onWall
    ? [
        roomObjects && {
          name: "objects",
          title: t("builder.roomObjects", { room: ROOM_TYPE_NAMES[plan.roomType] }),
          noun: t("builder.nounObjects"),
          objects: found.filter((o) => !isWallShape(o.shape) && !isCeilingLight(o.shape)),
          hint: t("builder.hintObjects"),
        },
        {
          name: "ceiling",
          title: t("builder.onTheCeiling"),
          noun: t("builder.nounCeilingLights"),
          objects: found.filter((o) => isCeilingLight(o.shape)),
          hint: t("builder.hintCeilingLights"),
        },
      ].filter((list) => list !== false)
    : [
        {
          name: "openings",
          title: t("builder.windowsAndDoors"),
          noun: t("builder.nounOpenings"),
          objects: found.filter((o) => isOpeningShape(o.shape)),
          hint: t("builder.hintOpenings"),
        },
        {
          name: "mounted",
          title: t("builder.onTheWalls"),
          noun: t("builder.nounMounted"),
          objects: found.filter((o) => isMountedShape(o.shape)),
          hint: t("builder.hintMounted"),
        },
      ]

  return (
    <div className="flex flex-col gap-5">
      <SearchField value={query} onChange={setQuery} label={t("builder.searchTheObjects")} placeholder={t("builder.searchTheObjects")} attribute="catalog-search" />
      {catalog.isError && <p className="text-sm text-destructive">{MESSAGES.catalogLoadFailed}</p>}
      {lists.map((list) => (
        <PanelSection key={list.name} name={list.name} title={list.title} hint={list.hint} attributes={{ "data-catalog-section": list.name }} tight defaultOpen>
          {list.objects.length === 0 && catalog.data && (
            // A word left in the search empties every list, on every tab: say so, with a way out.
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground" data-list-empty={list.name}>
              {query.trim() ? MESSAGES.searchNoMatch(list.noun, query.trim()) : MESSAGES.listNoMatch}
              {query.trim() && (
                <Button variant="outline" size="xs" onClick={() => setQuery("")} data-clear-search>
                  {t("builder.clearSearch")}
                </Button>
              )}
            </p>
          )}
          <ObjectList objects={list.objects} disabled={() => full} onChoose={choose} />
        </PanelSection>
      ))}
      <OtherObjects plan={plan} full={full} wall={wall} />
      <UploadProductButton className="w-full" />
    </div>
  )
}

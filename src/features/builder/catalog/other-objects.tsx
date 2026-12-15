import { useState } from "react"
import { useQueries } from "@tanstack/react-query"
import { LayoutGridIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { useProductSession } from "@/features/products/product-session"
import { UploadProductButton } from "@/features/products/upload-product-button"
import { MESSAGES, ROOM_TYPE, ROOM_TYPE_NAMES, type ProductCategory, type RoomType } from "@/lib/constants"
import { catalogQuery } from "../api"
import type { CatalogObject, Plan } from "../types"
import { isWallShape } from "../room/builder-store"
import { matchesSearch } from "./catalog-search"
import { DescribeObject } from "./describe-object"
import { SearchField } from "../inspector/fields"
import { Collapse } from "../inspector/collapse"
import { FoldToggle } from "../inspector/fold-toggle"
import { ObjectList } from "../inspector/object-list"
import { UploadedGroup } from "./uploaded-group"
import { t, tn } from "@/lib/i18n"

/** The group of the objects every room type has (windows, doors and most things to hang). */
const EVERY_ROOM = "every-room"

/** The group of the products users shared from their photos. */
const UPLOADED = "Uploaded"

/**
 * "Other": every room type's objects in one dialog, in a list per room that opens and closes (the room being built
 * first and open; "Every room" for what all of them have), searchable by name or type (a search opens every list with a
 * match). Choosing one shows, in the same dialog, the same choices as the room's own objects (its type, color, material,
 * size), with Back to the lists. Windows, doors and hung things need the Wall tab open, as in the panel.
 * At the bottom, "Describe an object" asks the AI for one from the user's words.
 * @param props.plan - The room being built.
 * @param props.full - Whether the room is full.
 * @param props.wall - The wall shown in the Wall tab, or null while another tab is open.
 */
export function OtherObjects({ plan, full, wall }: { plan: Plan; full: boolean; wall: number | null }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [opened, setOpened] = useState<string[]>([plan.roomType])
  const types = [plan.roomType, ...Object.values(ROOM_TYPE).filter((type) => type !== plan.roomType)]
  const catalogs = useQueries({ queries: types.map((type) => ({ ...catalogQuery(type), enabled: open })) })
  const [category, setCategory] = useState<ProductCategory | null>(null)
  const loading = catalogs.some((c) => c.isPending)
  const failed = catalogs.some((c) => c.isError)
  const searching = query.trim().length > 0
  const uploadedShown = !searching || category !== null
  // How many room types have each object: those all of them have go in "Every room".
  const counts = new Map<string, number>()

  const show = (next: boolean) => {
    setOpen(next)
    setQuery("")
  }

  // Choosing an object closes this dialog and opens the Add object page.
  const choose = (object: CatalogObject) => {
    useProductSession.getState().open({ kind: "object", object, wall: wall ?? plan.view })
    show(false)
  }

  const toggle = (name: string) => {
    setOpened(opened.includes(name) ? opened.filter((n) => n !== name) : [...opened, name])
  }

  catalogs.forEach((catalog) => (catalog.data ?? []).forEach((o) => counts.set(o.key, (counts.get(o.key) ?? 0) + 1)))
  const every = catalogs[0].data?.filter((o) => counts.get(o.key) === types.length) ?? []
  const groups = [
    { name: EVERY_ROOM, objects: every },
    ...catalogs.map((catalog, n) => ({ name: types[n] as string, objects: (catalog.data ?? []).filter((o) => counts.get(o.key) !== types.length) })),
  ]
    .map((group) => ({ ...group, objects: group.objects.filter((o) => matchesSearch(o, query)).sort((a, b) => tn(a.label).localeCompare(tn(b.label))) }))
    .filter((group) => group.objects.length > 0)

  return (
    <section className="space-y-2" aria-label={t("builder.otherObjects")}>
      <Button variant="outline" className="w-full border-primary dark:border-primary" disabled={full} onClick={() => show(true)} data-other-objects>
        <LayoutGridIcon data-icon="inline-start" />
        {t("builder.other")}
      </Button>
      <Dialog open={open} onOpenChange={show}>
        <DialogContent
          className="flex h-[min(90dvh,44rem)] flex-col gap-4 sm:max-w-lg"
          data-other-objects-dialog
        >
          <>
              <DialogHeader>
                <DialogTitle>{t("builder.otherObjects")}</DialogTitle>
                <DialogDescription>
                  {t("builder.everyRoomTypeS")}
                </DialogDescription>
              </DialogHeader>
              <SearchField
                value={query}
                onChange={setQuery}
                label={t("builder.searchEveryRoomS")}
                placeholder={t("builder.searchANameOr")}
                attribute="other-search"
              />
              <div className="-mx-2 min-h-0 flex-1 space-y-2 overflow-y-auto px-2">
                {failed && <p className="text-sm text-destructive">{MESSAGES.catalogLoadFailed}</p>}
                {loading && <p className="text-sm text-muted-foreground">{t("builder.loadingTheObjects")}</p>}
                {!loading && groups.length === 0 && !uploadedShown && <p className="text-sm text-muted-foreground">{t("builder.noMatchDescribe", { query: query.trim() })}</p>}
                {groups.map((group) => {
                  const unfolded = searching || opened.includes(group.name)
                  const title = group.name === EVERY_ROOM ? t("builder.everyRoom") : ROOM_TYPE_NAMES[group.name as RoomType]
                  const id = `other-${group.name}`

                  return (
                    <div key={group.name} data-other-group={group.name}>
                      <FoldToggle
                        open={unfolded}
                        controls={id}
                        onToggle={() => toggle(group.name)}
                        className="text-sm font-medium"
                        data-other-toggle={group.name}
                      >
                        <span>
                          {title} <span className="font-normal text-muted-foreground tabular-nums">({group.objects.length})</span>
                        </span>
                      </FoldToggle>
                      <Collapse open={unfolded} id={id} className="pt-1">
                          {wall === null && group.objects.some((o) => isWallShape(o.shape)) && (
                            <p className="px-2 text-xs text-muted-foreground">
                              {t("builder.windowsDoorsAndThings")}
                            </p>
                          )}
                          <ObjectList objects={group.objects} disabled={(o) => isWallShape(o.shape) && wall === null} onChoose={choose} draggable={false} />
                      </Collapse>
                    </div>
                  )
                })}
                {uploadedShown && (
                  <div data-other-group={UPLOADED}>
                    <FoldToggle
                      open={searching || opened.includes(UPLOADED)}
                      controls={`other-${UPLOADED}`}
                      onToggle={() => toggle(UPLOADED)}
                      className="text-sm font-medium"
                      data-other-toggle={UPLOADED}
                    >
                      <span>{t("builder.uploadedGroup")}</span>
                    </FoldToggle>
                    <Collapse open={searching || opened.includes(UPLOADED)} id={`other-${UPLOADED}`} className="pt-1">
                      <UploadedGroup category={category} onCategory={setCategory} query={query} wall={wall} onChoose={choose} />
                    </Collapse>
                  </div>
                )}
              </div>
              <Separator />
              <DescribeObject plan={plan} disabled={full} onAdded={() => show(false)} />
              <UploadProductButton className="w-full" onPicked={() => show(false)} />
            </>
        </DialogContent>
      </Dialog>
    </section>
  )
}

import { useState } from "react"
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { cn } from "cn"

import { PillTabs } from "@/components/pill-tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ConfirmDialog } from "@/features/designs/components"
import { LIMITS, MESSAGES } from "@/lib/constants"
import { useDeleteFloor, useSaveFloor } from "./api"
import type { Floor } from "./types"
import { t } from "@/lib/i18n"

/** How the bar's buttons move: their icons on hover, without the buttons leaving the tabs' centre line. */
const LIVELY = "group motion-safe:transition-colors motion-safe:duration-200"

/**
 * The floors as tabs, the shown one highlighted, with New floor, Rename and Delete floor.
 * @param props.floor - The floor shown.
 * @param props.floors - All floors.
 * @param props.onShow - Shows another floor.
 * @param props.onNew - Creates a floor.
 * @param props.creating - Whether one is being created.
 */
export function FloorBar({
  floor,
  floors,
  onShow,
  onNew,
  creating,
}: {
  floor: Floor
  floors: Floor[]
  onShow: (id: string | undefined) => void
  onNew: () => void
  creating: boolean
}) {
  const save = useSaveFloor()
  const remove = useDeleteFloor()
  // The name being typed; null while it isn't being changed.
  const [name, setName] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  /** Saves a typed name; an empty one keeps the old. */
  const rename = () => {
    const trimmed = name?.trim()

    if (trimmed && trimmed !== floor.name) {
      save.mutate({ id: floor.id, name: trimmed, rooms: floor.rooms })
    }

    setName(null)
  }

  return (
    <div className="flex flex-wrap items-center gap-2" data-floor-bar>
      <PillTabs
        label={t("photos.floors")}
        tabs={floors}
        value={floor.id}
        onPick={onShow}
        editing={
          name !== null && (
            <Input
              aria-label={t("photos.floorName")}
              className="h-7 w-44 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
              autoFocus
              value={name}
              maxLength={LIMITS.floor.name}
              data-floor-name
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => setName(event.target.value)}
              onBlur={rename}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur()
                } else if (event.key === "Escape") {
                  setName(null)
                }
              }}
            />
          )
        }
      />
      <Button variant="ghost" size="sm" className={cn(LIVELY, "text-primary hover:bg-accent hover:text-primary")} once disabled={creating} onClick={onNew} data-new-floor>
        <PlusIcon data-icon="inline-start" className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:rotate-90" />
        {t("photos.newFloor")}
      </Button>
      <Button variant="ghost" size="sm" className={cn(LIVELY, "hover:bg-accent hover:text-accent-foreground")} onClick={() => setName(floor.name)} data-rename-floor>
        <PencilIcon data-icon="inline-start" className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-rotate-12" />
        {t("photos.rename")}
      </Button>
      <Button variant="ghost" size="sm" className={cn(LIVELY, "text-destructive hover:bg-destructive/10 hover:text-destructive")} onClick={() => setDeleting(true)} data-delete-floor>
        <Trash2Icon data-icon="inline-start" className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:rotate-12 motion-safe:group-hover:scale-110" />
        {t("photos.deleteFloor")}
      </Button>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={MESSAGES.deleteFloorTitle(floor.name)}
        text={MESSAGES.deleteFloorText}
        action={t("photos.deleteFloor")}
        pending={remove.isPending}
        onConfirm={() => {
          remove.mutate(floor.id, {
            onSuccess: () => {
              setDeleting(false)
              onShow(undefined)
            },
          })
        }}
      />
    </div>
  )
}

import { useState } from "react"
import { LayoutGridIcon, PlusIcon } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"
import { useCreateStarterFloor } from "./api"
import { FloorBar } from "./floor-bar"
import { FloorEditor } from "./floor-editor"
import { floorRooms } from "./floor-starter"
import { NewFloorDialog } from "./new-floor-dialog"
import type { Floor } from "./types"
import { FLOOR_LINKS, type FloorHome } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * A design's floors, on its page and in the Builder: the tabs and the chosen floor, or a way to make the first one.
 * @param props.designId - The design.
 * @param props.floorId - The floor to show; the design's first when missing or gone.
 * @param props.all - Every floor of the account.
 * @param props.home - The starter home to offer first: with no floor yet, the new floor dialog opens on it.
 * @param props.onShow - Shows another floor.
 * @param props.onOpen - Shows a room's photos, when the page has its own way.
 * @param props.onChoose - Told which room is chosen on the floor (none: null).
 */
export function FloorSection({
  designId,
  floorId,
  all,
  home,
  onShow,
  onOpen,
  onChoose,
}: {
  designId: string
  floorId?: string
  all: Floor[]
  home?: FloorHome
  onShow: (id: string | undefined) => void
  onOpen?: (planId: string) => void
  onChoose?: (planId: string | null) => void
}) {
  const create = useCreateStarterFloor()
  const floors = all.filter((f) => f.designId === designId)
  const [asking, setAsking] = useState(home !== undefined && floors.length === 0)
  const floor = floors.find((f) => f.id === floorId) ?? floors[0]
  const defaultName = floors.length === 0 ? t("photos.groundFloor") : t("photos.floorN", { n: floors.length + 1 })
  const add = () => setAsking(true)
  const dialog = (
    <NewFloorDialog
      open={asking}
      onOpenChange={setAsking}
      defaultName={defaultName}
      home={home}
      busy={create.isPending}
      onCreate={({ name, home, colors, layout }) => {
        create.mutate({ designId, name, rooms: floorRooms(home, colors, layout !== "empty", designId), home, links: FLOOR_LINKS[home], bare: layout === "shell" }, {
          onSuccess: (made) => {
            setAsking(false)
            onShow(made.id)
          },
        })
      }}
    />
  )

  if (!floor) {
    return (
      <>
      <EmptyState
        icon={LayoutGridIcon}
        title={t("photos.noFloorYet")}
        text={t("photos.aFloorPutsYour")}
        action={
          <Button size="lg" disabled={create.isPending} onClick={add} data-new-floor>
            <PlusIcon data-icon="inline-start" />
            {t("photos.createAFloor")}
          </Button>
        }
      />
      {dialog}
      </>
    )
  }

  return (
    <div className="space-y-4">
      {/* Outside the floor's own part, which starts over for each floor, so the tabs' highlight can slide. */}
      <FloorBar key={designId} floor={floor} floors={floors} onShow={onShow} onNew={add} creating={create.isPending} />
      <FloorEditor key={floor.id} floor={floor} floors={all} onOpen={onOpen} onChoose={onChoose} />
      {dialog}
    </div>
  )
}

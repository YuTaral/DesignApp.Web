import { LayoutGridIcon, PlusIcon } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"
import { useCreateFloor } from "./api"
import { FloorBar } from "./floor-bar"
import { FloorEditor } from "./floor-editor"
import type { Floor } from "./types"

/**
 * A design's floors, on its page and in the Builder: the tabs and the chosen floor, or a way to make the first one.
 * @param props.designId - The design.
 * @param props.floorId - The floor to show; the design's first when missing or gone.
 * @param props.all - Every floor of the account.
 * @param props.onShow - Shows another floor.
 * @param props.onOpen - Shows a room's photos, when the page has its own way.
 */
export function FloorSection({
  designId,
  floorId,
  all,
  onShow,
  onOpen,
}: {
  designId: string
  floorId?: string
  all: Floor[]
  onShow: (id: string | undefined) => void
  onOpen?: (planId: string) => void
}) {
  const create = useCreateFloor()
  const floors = all.filter((f) => f.designId === designId)
  const floor = floors.find((f) => f.id === floorId) ?? floors[0]

  /** Creates the design's next floor and shows it. */
  const add = () => {
    const name = floors.length === 0 ? "Ground floor" : `Floor ${floors.length + 1}`

    create.mutate({ designId, name }, { onSuccess: (made) => onShow(made.id) })
  }

  if (!floor) {
    return (
      <EmptyState
        icon={LayoutGridIcon}
        title="No floor yet"
        text="A floor puts your rooms side by side on one plan."
        action={
          <Button size="lg" once disabled={create.isPending} onClick={add} data-new-floor>
            <PlusIcon data-icon="inline-start" />
            Create a floor
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Outside the floor's own part, which starts over for each floor, so the tabs' highlight can slide. */}
      <FloorBar key={designId} floor={floor} floors={floors} onShow={onShow} onNew={add} creating={create.isPending} />
      <FloorEditor key={floor.id} floor={floor} floors={all} onOpen={onOpen} />
    </div>
  )
}

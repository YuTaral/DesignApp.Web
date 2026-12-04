import { useRef, useState } from "react"
import { useQueries } from "@tanstack/react-query"
import { PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { MESSAGES, ROOM_TYPE } from "@/lib/constants"
import { AddObjectDialog } from "./add-object-dialog"
import { catalogQuery, useCatalog, type Plan, type PlanItem } from "./api"
import { useBuilderStore, variationOf } from "./builder-store"

/** Opens the selected product in the shared dialog and saves its changes in one plan update. */
export function EditSelectedObject({ plan, item }: { plan: Plan; item: PlanItem }) {
  const button = useRef<HTMLButtonElement>(null)
  const [editing, setEditing] = useState<PlanItem | null>(null)
  const catalog = useCatalog(plan.roomType)
  const currentMatch = editing && variationOf(catalog.data ?? [], editing)
  const crossRoom = editing !== null && !currentMatch
  const other = useQueries({
    queries: Object.values(ROOM_TYPE).filter((type) => type !== plan.roomType)
      .map((type) => ({ ...catalogQuery(type), enabled: crossRoom })),
  })
  const borrowed = crossRoom ? variationOf(other.flatMap((query) => query.data ?? []), editing) : null
  const found = currentMatch || borrowed
  const loading = crossRoom && (catalog.isFetching || other.some((query) => query.isFetching))
  const save = (draft: PlanItem) => {
    const state = useBuilderStore.getState()
    const index = editing && state.plan?.id === plan.id ? state.plan.items.indexOf(editing) : -1

    if (index >= 0) {
      state.update(index, draft)
    } else {
      toast.error(MESSAGES.editObjectUnavailable)
    }
  }

  return (
    <>
      <Button ref={button} aria-label="Edit selected product" data-edit-object onClick={() => setEditing(item)}>
        <PencilIcon data-icon="inline-start" />
        Edit
      </Button>
      <AddObjectDialog
        plan={plan}
        object={editing ? found?.object ?? null : null}
        wall={editing?.wall ?? null}
        edit={editing ? { item: editing, variantIndex: found?.index ?? -1, onSave: save } : undefined}
        loading={loading}
        onClose={() => setEditing(null)}
        returnFocus={() => button.current?.focus()}
      />
    </>
  )
}

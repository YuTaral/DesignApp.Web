import { useRef, useState } from "react"
import { useQueries } from "@tanstack/react-query"
import { PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { MarkDialog } from "@/features/products/mark-dialog"
import { useProductsById, type UploadedProduct } from "@/features/products/api"
import { setProductImages } from "./product-texture"
import { MESSAGES, ROOM_TYPE } from "@/lib/constants"
import { AddObjectDialog } from "./add-object-dialog"
import { catalogQuery, useCatalog, type Plan, type PlanItem } from "./api"
import { isWallShape, useBuilderStore, variationOf } from "./builder-store"

/** Opens the selected product in the shared dialog and saves its changes in one plan update. */
export function EditSelectedObject({ plan, item }: { plan: Plan; item: PlanItem }) {
  const button = useRef<HTMLButtonElement>(null)
  const [editing, setEditing] = useState<PlanItem | null>(null)
  const products = useProductsById(item.productId ? [item.productId] : [])
  const own = item.productId ? products.data?.find((product) => product.id === item.productId && product.mine) : undefined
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

  const saved = (product: UploadedProduct) => {
    const state = useBuilderStore.getState()
    const index = state.plan?.id === plan.id ? state.plan.items.indexOf(item) : -1

    if (index < 0) {
      toast.error(MESSAGES.editObjectUnavailable)

      return
    }

    // A product keeps standing or hanging where it is: only its look and size change.
    const shape = isWallShape(product.shape) === isWallShape(item.shape) ? (product.shape as PlanItem["shape"]) : item.shape

    setProductImages([product])
    state.update(index, { label: product.name, shape, width: product.width, depth: product.depth, height: product.height, color: product.color })
  }

  if (own) {
    return (
      <>
        <Button aria-label="Edit selected product" data-edit-object onClick={() => setEditing(item)}>
          <PencilIcon data-icon="inline-start" />
          Edit
        </Button>
        {editing && <MarkDialog product={own} onClose={() => setEditing(null)} onSaved={saved} />}
      </>
    )
  }

  return (
    <>
      <Button ref={button} aria-label="Edit selected product" data-edit-object disabled={!!item.productId && products.isPending} onClick={() => setEditing(item)}>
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

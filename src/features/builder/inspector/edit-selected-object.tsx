import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useProductSession } from "@/features/products/product-session"
import { useProductsById, type UploadedProduct } from "@/features/products/api"
import { setProductImages } from "../scene/product-texture"
import { MESSAGES, ROOM_TYPE } from "@/lib/constants"
import { catalogQuery } from "../api"
import type { Plan, PlanItem } from "../types"
import { isWallShape, useBuilderStore, variationOf } from "../room/builder-store"
import { t } from "@/lib/i18n"

/** Opens the selected product on the Edit page (once its catalog choices are known) and saves its changes in one plan update. */
export function EditSelectedObject({ plan, item }: { plan: Plan; item: PlanItem }) {
  const queryClient = useQueryClient()
  const [opening, setOpening] = useState(false)
  const products = useProductsById(item.productId ? [item.productId] : [])
  const own = item.productId ? products.data?.find((product) => product.id === item.productId && product.mine) : undefined

  const save = (draft: PlanItem) => {
    const state = useBuilderStore.getState()
    const index = state.plan?.id === plan.id ? state.plan.items.indexOf(item) : -1

    if (index >= 0) {
      state.update(index, draft)
    } else {
      toast.error(MESSAGES.editObjectUnavailable)
    }
  }

  /** Finds the item's catalog choices (this room type's, else any other's) and opens the Edit page with them. */
  const edit = async () => {
    setOpening(true)

    try {
      const current = await queryClient.ensureQueryData(catalogQuery(plan.roomType))
      const types = Object.values(ROOM_TYPE).filter((type) => type !== plan.roomType)
      const others = variationOf(current, item) ? [] : await Promise.all(types.map((type) => queryClient.ensureQueryData(catalogQuery(type))))
      const found = variationOf(current, item) ?? variationOf(others.flat(), item)

      useProductSession.getState().open({
        kind: "object",
        object: found?.object ?? null,
        wall: item.wall ?? plan.view,
        edit: { item, variantIndex: found?.index ?? -1, onSave: save },
      })
    } finally {
      setOpening(false)
    }
  }

  const saved = (product: UploadedProduct, instructions: string) => {
    const state = useBuilderStore.getState()
    const index = state.plan?.id === plan.id ? state.plan.items.indexOf(item) : -1

    if (index < 0) {
      toast.error(MESSAGES.editObjectUnavailable)

      return
    }

    // A product keeps standing or hanging where it is: only its look and size change.
    const shape = isWallShape(product.shape) === isWallShape(item.shape) ? (product.shape as PlanItem["shape"]) : item.shape

    setProductImages([product])
    state.update(index, { photoInstructions: instructions || null, label: product.name, shape, width: product.width, depth: product.depth, height: product.height, color: product.color })
  }

  if (own) {
    return (
      <Button aria-label={t("builder.editSelectedProduct")} data-edit-object onClick={() => useProductSession.getState().open({ kind: "upload", product: own, photoInstructions: item.photoInstructions, onSaved: saved })}>
        <PencilIcon data-icon="inline-start" />
        {t("builder.edit")}
      </Button>
    )
  }

  return (
    <Button aria-label={t("builder.editSelectedProduct")} data-edit-object disabled={(!!item.productId && products.isPending) || opening} onClick={edit}>
      <PencilIcon data-icon="inline-start" />
      {t("builder.edit")}
    </Button>
  )
}

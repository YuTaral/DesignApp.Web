import { Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { toCatalogObject, useProductPages, useRemoveProduct } from "@/features/products/api"
import { errorMessage } from "@/lib/api"
import { MESSAGES, PRODUCT_CATEGORY, PRODUCT_CATEGORY_NAMES, type ProductCategory } from "@/lib/constants"
import type { CatalogObject } from "../types"
import { isWallShape } from "../room/builder-store"
import { matchesSearch } from "./catalog-search"
import { ObjectList } from "../inspector/object-list"
import { t } from "@/lib/i18n"

/**
 * The products users shared, in the Other dialog: pick a category and only that category's products load, a page at a
 * time (the list may be very long). A search narrows the products loaded.
 * @param props.category - The chosen category, or null while none is.
 * @param props.onCategory - Called when the user picks another category.
 * @param props.query - The dialog's search text.
 * @param props.wall - The wall shown in the Wall tab, or null while another tab is open.
 * @param props.onChoose - Opens the dialog for a product.
 */
export function UploadedGroup({ category, onCategory, query, wall, onChoose }: { category: ProductCategory | null; onCategory: (category: ProductCategory | null) => void; query: string; wall: number | null; onChoose: (object: CatalogObject) => void }) {
  const pages = useProductPages(category)
  const removeProduct = useRemoveProduct()
  const objects = (pages.data?.pages.flat() ?? []).map(toCatalogObject).filter((o) => matchesSearch(o, query))

  return (
    <div className="space-y-2 px-2" data-uploaded-group>
      <NativeSelect value={category ?? ""} onChange={(e) => onCategory((e.target.value || null) as ProductCategory | null)} aria-label={t("builder.categoryOfTheUploaded")} data-uploaded-category>
        <option value="">{t("builder.chooseACategory")}</option>
        {Object.values(PRODUCT_CATEGORY).map((value) => <option key={value} value={value}>{PRODUCT_CATEGORY_NAMES[value]}</option>)}
      </NativeSelect>
      {category === null && <p className="text-xs text-muted-foreground">{MESSAGES.productsPickCategory}</p>}
      {pages.isPending && category !== null && <p className="text-sm text-muted-foreground">{t("builder.loadingTheProducts")}</p>}
      {pages.isError && <p className="text-sm text-destructive">{MESSAGES.productsLoadFailed}</p>}
      {pages.data && objects.length === 0 && <p className="text-sm text-muted-foreground">{query.trim() ? t("builder.noMatchHere", { query: query.trim() }) : MESSAGES.productsNoneInCategory}</p>}
      <div className="-mx-2">
        <ObjectList
          objects={objects}
          disabled={(o) => isWallShape(o.shape) && wall === null}
          onChoose={onChoose}
          draggable={false}
          note={(o) => o.category ?? ""}
          trailing={(o) => o.uploadedId && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("designs.remove", { label: o.label })}
              data-remove-product={o.uploadedId}
              disabled={removeProduct.isPending}
              onClick={() => removeProduct.mutate(o.uploadedId!, {
                onSuccess: () => toast.success(MESSAGES.productRemoved),
                onError: (error) => toast.error(errorMessage(error)),
              })}
            >
              <Trash2Icon />
            </Button>
          )}
        />
      </div>
      {pages.hasNextPage && (
        <Button variant="outline" size="sm" className="w-full" disabled={pages.isFetchingNextPage} onClick={() => pages.fetchNextPage()} data-uploaded-more>
          {pages.isFetchingNextPage ? t("builder.loadingDots") : t("builder.showMore")}
        </Button>
      )}
    </div>
  )
}

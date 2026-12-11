import { useEffect } from "react"
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { getJson, sendForm, sendJson } from "@/lib/api"
import { API, ITEM_FORM, ITEM_SHAPE, PRODUCT_FIELDS, PRODUCTS, QUERY_KEYS, type ItemShape, type ProductCategory } from "@/lib/constants"
import type { CatalogObject } from "@/features/builder/types"
import { setProductImages } from "@/features/builder/scene/product-texture"

/** A product a user shared (mirrors the API's UploadedProductResponse). */
export type UploadedProduct = {
  id: string
  name: string
  category: ProductCategory
  shape: ItemShape
  width: number
  depth: number
  height: number
  color: string
  /** What it is made of; empty when not said. */
  material: string
  /** The owner's notes; empty when none. */
  notes: string
  /** Where its cropped image is (the address changes with the crop). */
  imageUrl: string
  /** Where the photo it was marked on is (its crop for a product shared before photos were kept). */
  sourceUrl: string
  /** The marked part of that photo, as shares of it from 0 to 1. */
  selectionX: number
  selectionY: number
  selectionWidth: number
  selectionHeight: number
  /** Whether the signed-in user shared it, and may remove it. */
  mine: boolean
  createdAt: string
}

/** What the user says about one marked part of a photo, with its cropped image. */
export type NewProduct = {
  image: Blob
  /** The whole photo, when it is sent (a new product; a changed one keeps its photo). */
  source?: Blob
  selectionX: number
  selectionY: number
  selectionWidth: number
  selectionHeight: number
  name: string
  category: ProductCategory
  shape: ItemShape
  width: number
  depth: number
  height: number
  color: string
  material: string
  notes: string
}

/**
 * A shared product as an object to add to a room: one type, in the product's size and color, with its image shown in the lists.
 * @param product - The product.
 */
export function toCatalogObject(product: UploadedProduct): CatalogObject {
  const { name, shape, width, depth, height, color, material } = product
  const elevation = shape === ITEM_SHAPE.WallBox ? 140 : 0
  const variant = { key: "standard", name, label: name, shape, width, depth, height, elevation, form: ITEM_FORM.Standard, toCeiling: false, materials: [], material: "" }

  return {
    key: `${PRODUCTS.keyPrefix}${product.id}`, label: name, shape, width, depth, height, color, elevation, form: ITEM_FORM.Standard,
    variants: [variant], dressing: [], materials: [], material, image: product.imageUrl, productId: product.id, category: product.category, uploadedId: product.mine ? product.id : undefined,
  }
}

/**
 * Loads one category of the shared products, a page at a time (the list may be long): nothing loads until a category is chosen.
 * @param category - The category to list; null while none is chosen.
 */
export function useProductPages(category: ProductCategory | null) {
  return useInfiniteQuery({
    queryKey: [...QUERY_KEYS.products, "category", category],
    queryFn: ({ pageParam, signal }) => getJson<UploadedProduct[]>(`${API.products}?${new URLSearchParams({ category: category!, skip: String(pageParam), take: String(PRODUCTS.pageSize) })}`, signal, "no-cache"),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === PRODUCTS.pageSize ? pages.length * PRODUCTS.pageSize : undefined),
    enabled: category !== null,
  })
}

/**
 * Loads some shared products by id: the ones a room's objects were made from.
 * @param ids - The products' ids; nothing loads while there are none.
 */
export function useProductsById(ids: readonly string[]) {
  const wanted = [...new Set(ids)].sort()

  return useQuery({
    queryKey: [...QUERY_KEYS.products, "ids", wanted.join(",")],
    queryFn: ({ signal }) => getJson<UploadedProduct[]>(`${API.products}?${new URLSearchParams({ ids: wanted.join(","), take: String(wanted.length) })}`, signal, "no-cache"),
    enabled: wanted.length > 0,
  })
}

/** The form of a product: its images (those sent) and what the user says about it. */
function productForm(product: NewProduct) {
  const form = new FormData()

  form.append(PRODUCT_FIELDS.image, product.image, "product.jpg")

  if (product.source) {
    form.append(PRODUCT_FIELDS.source, product.source, "photo.jpg")
  }

  form.append(PRODUCT_FIELDS.name, product.name)
  form.append(PRODUCT_FIELDS.category, product.category)
  form.append(PRODUCT_FIELDS.shape, product.shape)
  form.append(PRODUCT_FIELDS.width, String(product.width))
  form.append(PRODUCT_FIELDS.depth, String(product.depth))
  form.append(PRODUCT_FIELDS.height, String(product.height))
  form.append(PRODUCT_FIELDS.color, product.color)
  form.append(PRODUCT_FIELDS.material, product.material)
  form.append(PRODUCT_FIELDS.notes, product.notes)
  form.append(PRODUCT_FIELDS.selectionX, String(product.selectionX))
  form.append(PRODUCT_FIELDS.selectionY, String(product.selectionY))
  form.append(PRODUCT_FIELDS.selectionWidth, String(product.selectionWidth))
  form.append(PRODUCT_FIELDS.selectionHeight, String(product.selectionHeight))

  return form
}

/** What the AI read from a product's photo (mirrors the API's ProductSuggestionResponse). */
export type ProductSuggestion = {
  name: string
  category: ProductCategory
  shape: ItemShape
  width: number
  depth: number
  height: number
  color: string
  material: string
}

/** Asks the plan's AI to read a cropped photo of a product into the form's details (the real AI costs a cent or two). Nothing is saved. */
export function useSuggestProduct() {
  return useMutation({
    mutationFn: ({ planId, image }: { planId: string; image: Blob }) => {
      const form = new FormData()

      form.append(PRODUCT_FIELDS.image, image, "product.jpg")
      form.append(PRODUCT_FIELDS.planId, planId)

      return sendForm<ProductSuggestion>(`${API.products}/suggest`, form)
    },
  })
}

/** What {@link useShareProducts} fails with when it stops part way: the products shared before. */
export type PartlyShared = Error & { shared: UploadedProduct[] }

/** Shares products one after the other, and refreshes the list. Gives the products shared; fails with {@link PartlyShared} when one is refused. */
export function useShareProducts() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (products: NewProduct[]) => {
      const shared: UploadedProduct[] = []

      try {
        for (const product of products) {
          shared.push(await sendForm<UploadedProduct>(API.products, productForm(product)))
        }
      } catch (error) {
        throw Object.assign(error instanceof Error ? error : new Error(String(error)), { shared })
      }

      return shared
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products }),
  })
}

/** Changes one of the user's own products (its images only when sent), and refreshes the list. */
export function useUpdateProduct() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, product }: { id: string; product: NewProduct }) => sendForm<UploadedProduct>(API.product(id), productForm(product), "PUT"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products }),
  })
}

/** Removes one of the user's own products, and refreshes the list. */
export function useRemoveProduct() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => sendJson<void>("DELETE", API.product(id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products }),
  })
}

/**
 * Loads the uploaded products an open room's objects were made from and tells the 3D view where their images are.
 * @param ids - The products' ids (those of the room's objects made from one).
 */
export function useProductImages(ids: readonly string[]) {
  const products = useProductsById(ids)

  useEffect(() => {
    if (products.data) {
      setProductImages(products.data)
    }
  }, [products.data])
}

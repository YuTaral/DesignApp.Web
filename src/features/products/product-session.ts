import { create } from "zustand"

import { PRODUCTS } from "@/lib/constants"
import type { CatalogObject } from "@/features/builder/types"
import type { EditSource } from "@/features/builder/inspector/object-screen"
import type { UploadedProduct } from "./api"

/** What the second page is open for: a photo to upload products from (or a shared product to change), or a catalog object to add (or a plan item to edit). */
export type ProductSession =
  | {
      kind: "upload"
      /** The photo chosen (a new upload). */
      file?: Blob
      /** The product to change, instead of a new photo. */
      product?: UploadedProduct
      /** Private to this placement, separate from the catalog listing. */
      photoInstructions?: string | null
      /** Called after the product was saved, with it. */
      onSaved?: (product: UploadedProduct, instructions: string) => void
    }
  | {
      kind: "object"
      /** The catalog object being added (null when editing an item that has none). */
      object: CatalogObject | null
      /** The wall a wall item is added to. */
      wall: number
      /** The item being edited, instead of adding the object. */
      edit?: EditSource
    }

/** Which of the builder's two pages shows ("product" is the second one, whatever it holds). */
export type ProductPage = "room" | "product"

type ProductSessionStore = {
  /** The open second page, or null when there is none (the builder is the only page). */
  session: ProductSession | null
  /** Whether the page is sliding out after being closed (a new one may then replace it at once). */
  leaving: boolean
  /** A page waiting for the user to agree to replace the open one, or null. */
  replacing: ProductSession | null
  /** Counts the pages opened, so each one starts from fresh state. */
  serial: number
  /** The page shown while a session is open. */
  page: ProductPage
  /** Opens the second page for a photo, a product or an object, and shows it. One already open is not lost silently: the user is asked first. */
  open: (session: ProductSession) => void
  /** Replaces the open page with the one waiting (the user agreed). */
  confirmReplace: () => void
  /** Keeps the open page (the user declined). */
  keepOpen: () => void
  /** Shows a page; the session stays, so the user can go back and forth. */
  show: (page: ProductPage) => void
  /** Leaves the second page for good: it slides out, then the page is removed. */
  close: () => void
}

/** The second page's session: it lives beside the builder, so going back to the room doesn't lose the marks. */
export const useProductSession = create<ProductSessionStore>((set, get) => ({
  session: null,
  serial: 0,
  page: "room",
  leaving: false,
  replacing: null,
  open: (session) => {
    if (get().session && !get().leaving) {
      set({ replacing: session })

      return
    }

    set({ session, serial: get().serial + 1, page: "product", leaving: false, replacing: null })
  },
  confirmReplace: () => {
    const next = get().replacing

    if (next) {
      set({ session: next, serial: get().serial + 1, page: "product", leaving: false, replacing: null })
    }
  },
  keepOpen: () => set({ replacing: null }),
  show: (page) => set({ page }),
  close: () => {
    const closing = get().session

    set({ page: "room", leaving: true })
    // Removed once it has slid out (unless another one was opened meanwhile).
    window.setTimeout(() => {
      if (get().session === closing) {
        set({ session: null, leaving: false })
      }
    }, PRODUCTS.slideMs)
  },
}))

import { useEffect, useState, type ReactNode } from "react"
import { PlusIcon, XIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { useProductSession } from "@/features/products/product-session"
import { t } from "@/lib/i18n"

/**
 * Where the builder's catalog stands: the left column on a desktop; on a phone, a sheet that an "Add objects" button at
 * the bottom of the screen opens over the plan, so the objects aren't a long scroll below it. The sheet closes once an
 * object is added (to show it where it landed), with its ×, Escape or a tap outside.
 * @param props.items - How many objects the room has.
 * @param props.offered - Whether the button is offered (not while the room's shape is edited).
 * @param props.children - The catalog.
 */
export function CatalogAside({ items, offered, children }: { items: number; offered: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [counted, setCounted] = useState(items)
  // An object's dialog is a screen of its own, which closes itself on Escape.
  const screenOpen = useProductSession((state) => state.session !== null)

  if (counted !== items) {
    setCounted(items)

    if (items > counted) {
      setOpen(false)
    }
  }

  useEffect(() => {
    if (!open || screenOpen) {
      return
    }

    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("[role=dialog]")) {
        setOpen(false)
      }
    }

    window.addEventListener("keydown", close)

    return () => {
      window.removeEventListener("keydown", close)
    }
  }, [open, screenOpen])

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" aria-hidden onClick={() => setOpen(false)} />}
      <aside
        aria-label={t("photos.objects")}
        className={cn(
          "rounded-2xl border bg-card p-4 shadow-soft lg:w-60 lg:p-3 lg:shrink-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]",
          open ? "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:max-h-[80dvh] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:rounded-b-none max-lg:pt-0 max-lg:pb-[calc(1rem+env(safe-area-inset-bottom))]" : "max-lg:hidden"
        )}
        data-catalog-aside
      >
        <div className="sticky top-0 z-10 -mx-4 mb-2 flex items-center justify-between bg-card px-4 py-2 lg:hidden">
          <p className="font-medium">{t("builder.addObjects")}</p>
          <Button variant="ghost" size="icon" aria-label={t("builder.closeObjects")} onClick={() => setOpen(false)} data-catalog-close>
            <XIcon />
          </Button>
        </div>
        {children}
      </aside>
      {offered && !open && (
        <>
          <div className="order-last h-12 lg:hidden" aria-hidden />
          <Button size="lg" className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 rounded-full shadow-float lg:hidden"
            onClick={() => setOpen(true)} data-catalog-open>
            <PlusIcon data-icon="inline-start" />
            {t("builder.addObjects")}
          </Button>
        </>
      )}
    </>
  )
}

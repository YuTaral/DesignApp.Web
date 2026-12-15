import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, ImageUpIcon, PencilIcon, PlusIcon, XIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/features/designs/components"
import { ObjectScreen } from "@/features/builder/inspector/object-screen"
import type { Plan } from "@/features/builder/types"
import { MarkScreen } from "./mark-screen"
import { useProductSession, type ProductSession } from "./product-session"
import { t, tn } from "@/lib/i18n"

/** The height of the navigation bar above the pages (see {@link ProductNav}). */
const NAV = "2.5rem"

/** The name and icon of a second page's tab. */
function tabOf(session: ProductSession) {
  if (session.kind === "upload") {
    return { title: session.product ? t("builder.editProduct") : t("builder.uploadProducts"), Icon: ImageUpIcon }
  }

  const label = tn(session.edit ? session.edit.item.label : session.object?.label ?? t("builder.objectWord"))

  return { title: session.edit ? t("builder.editLabel", { label }) : t("builder.addLabel", { label }), Icon: session.edit ? PencilIcon : PlusIcon }
}

/**
 * The navigation bar above the builder while a second page is open: Room and the Upload (or Edit) page, to go back and forth
 * without losing the marks, and a cross that gives the page up. Sticky under the site header.
 */
export function ProductNav() {
  const { session, page, show, close } = useProductSession()

  if (!session) {
    return null
  }

  const { title, Icon } = tabOf(session)

  const onProduct = page === "product"
  const tab = "relative z-10 flex h-8 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors duration-300 active:scale-95 [&_svg]:transition-transform [&_svg]:duration-300"

  return (
    <nav
      aria-label={t("builder.pages")}
      style={{ height: NAV }}
      className="sticky top-[calc(3.5rem+1px)] z-30 flex items-center justify-center gap-2 border-b bg-background/95 px-3 backdrop-blur"
      data-product-nav
    >
      {/* Two equal tabs under one pill that slides from one to the other. */}
      <div className="relative grid grid-cols-2 rounded-full border bg-muted/60 p-0.5 shadow-soft">
        <span
          aria-hidden
          className={cn("absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-primary shadow-float transition-transform duration-500 ease-[cubic-bezier(.34,1.56,.64,1)]", onProduct && "translate-x-full")}
        />
        <button type="button" aria-current={!onProduct ? "page" : undefined} onClick={() => show("room")} data-nav-room className={cn(tab, "[&_svg]:-translate-x-0 hover:[&_svg]:-translate-x-0.5", !onProduct ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          <ArrowLeftIcon className="size-4" />
          {t("builder.room")}
        </button>
        <button type="button" aria-current={onProduct ? "page" : undefined} onClick={() => show("product")} aria-label={title} data-nav-product className={cn(tab, "hover:[&_svg]:-translate-y-0.5", onProduct ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          <Icon className="size-4" />
          {session.kind === "upload" ? (
            <>
              <span className="whitespace-nowrap sm:hidden">{session.product ? t("builder.editProduct") : t("builder.upload")}</span>
              <span className="hidden whitespace-nowrap sm:inline">{title}</span>
            </>
          ) : <span className="max-w-32 truncate">{title}</span>}
        </button>
      </div>
      <Button variant="ghost" size="icon-sm" aria-label={t("builder.closeTitle", { title })} onClick={close} data-nav-close className="rounded-full transition-transform duration-300 hover:rotate-90">
        <XIcon />
      </Button>
    </nav>
  )
}

/**
 * The builder's second page (Upload, or Add / Edit object): it slides in from the right over the builder (which stays mounted underneath,
 * so its plan and 3D view are as the user left them) and slides back out when the user goes to the Room page, or when a product
 * is added or saved. Hidden pages can't be reached by keyboard or screen reader.
 */
export function ProductScreen({ plan }: { plan: Plan }) {
  const { session, page, serial, replacing, close, confirmReplace, keepOpen } = useProductSession()
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    // Drawn out of view first, so sliding in is a change the browser animates.
    const frame = window.requestAnimationFrame(() => setEntered(session !== null))

    return () => window.cancelAnimationFrame(frame)
  }, [session])

  const shown = session !== null && entered && page === "product"
  const adding = session?.kind === "object"
  const screen = useRef<HTMLDivElement>(null)
  const wasShown = useRef(false)

  useEffect(() => {
    // Keyboard and screen-reader users follow the page: focus moves onto it when it opens, and onto its tab when the room comes back
    // (a moment later, when the page being shown has become visible: a hidden one can't take focus).
    const wasOn = wasShown.current
    const timer = window.setTimeout(() => {
      if (shown) {
        screen.current?.focus({ preventScroll: true })
      } else if (wasOn) {
        document.querySelector<HTMLElement>("[data-nav-room]")?.focus({ preventScroll: true })
      }
    }, 80)

    wasShown.current = shown

    return () => window.clearTimeout(timer)
  }, [shown])

  useEffect(() => {
    // Escape leaves an Add / Edit page, as it closed the dialog it was.
    if (!shown || !adding) {
      return undefined
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("[role=dialog], [role=listbox], [role=menu]")) {
        close()
      }
    }

    document.addEventListener("keydown", onKey)

    return () => document.removeEventListener("keydown", onKey)
  }, [shown, adding, close])

  if (!session) {
    return null
  }

  return (
    <>
      <div
        ref={screen}
        tabIndex={-1}
        inert={!shown}
        aria-hidden={!shown}
        style={{ top: `calc(3.5rem + 1px + ${NAV})` }}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 overflow-y-auto scroll-pb-20 bg-background outline-none transition-[transform,opacity,visibility] duration-300 ease-out motion-reduce:transition-opacity",
          shown ? "visible translate-x-0 opacity-100" : "invisible translate-x-full opacity-0"
        )}
        data-product-screen
        data-shown={shown}
      >
        {/* The content rises into place a moment after the page has slid in, and drops away as it leaves. */}
        <div className={cn("transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none", shown ? "translate-y-0 opacity-100 delay-150" : "translate-y-6 opacity-0")}>
          {session.kind === "upload" ? (
            <MarkScreen key={serial} file={session.file} product={session.product} photoInstructions={session.photoInstructions} onClose={close} onSaved={session.onSaved} />
          ) : (
            <ObjectScreen key={serial} plan={plan} object={session.object} wall={session.wall} edit={session.edit} onClose={close} />
          )}
        </div>
      </div>
      <ConfirmDialog
        open={replacing !== null}
        onOpenChange={(next) => !next && keepOpen()}
        title={t("builder.replaceTheOpenPage")}
        text={t(session.kind === "upload" ? "builder.replaceUpload" : "builder.replaceChanges")}
        action={t("builder.replaceIt")}
        pending={false}
        onConfirm={confirmReplace}
      />
    </>
  )
}

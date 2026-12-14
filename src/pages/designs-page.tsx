import { useRef, useState } from "react"
import { Link, useSearch } from "@tanstack/react-router"
import { ChevronLeftIcon, ChevronRightIcon, LayoutGridIcon, LogInIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { Page, PageTitle } from "@/components/page"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccount } from "@/features/account/api"
import { useDesigns, type Design } from "@/features/designs/api"
import { DeleteDesignDialog, DesignCover, DesignDetailsDialog } from "@/features/designs/components"
import { dateFormat, roomCount } from "@/features/designs/format"
import { latestPhotos } from "@/features/designs/rooms"
import { errorMessage } from "@/lib/api"
import { DESIGNS, MESSAGES, ROUTES } from "@/lib/constants"

/** Route `/designs`: the account's designs, a page at a time (`?page=`), or an invitation to sign in. */
export function DesignsPage() {
  const account = useAccount()
  const signedIn = account.data?.signedIn === true
  const designs = useDesigns(signedIn)
  const search = useSearch({ from: ROUTES.designs })
  const list = designs.data ?? []
  const pages = Math.max(1, Math.ceil(list.length / DESIGNS.pageSize))
  // A page past the end (its last design was deleted, or an old link) shows the last one.
  const page = Math.min(search.page ?? 1, pages)
  const shown = list.slice((page - 1) * DESIGNS.pageSize, page * DESIGNS.pageSize)

  return (
    <Page>
      <PageTitle title="My designs" description="Each design holds one or more rooms, each with its own colors." />

      {account.isPending || (signedIn && designs.isPending) ? (
        <CardGrid>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />
          ))}
        </CardGrid>
      ) : !signedIn ? (
        <EmptyState
          icon={LogInIcon}
          title={MESSAGES.designsSignIn}
          text={MESSAGES.designsAnyDevice}
          action={
            <Button size="lg" asChild>
              <Link to={ROUTES.signIn} search={{ redirect: ROUTES.designs }}>
                Sign in
              </Link>
            </Button>
          }
        />
      ) : designs.isError ? (
        <EmptyState
          tone="error"
          icon={TriangleAlertIcon}
          title={MESSAGES.designsLoadFailed}
          text={errorMessage(designs.error)}
          action={
            <Button size="lg" onClick={() => designs.refetch()}>
              Try again
            </Button>
          }
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon={LayoutGridIcon}
          title={MESSAGES.noDesigns}
          text={MESSAGES.noDesignsHint}
          action={
            <Button size="lg" asChild>
              <Link to={ROUTES.build}>
                Open Builder
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <CardGrid>
            {shown.map((design) => (
              <DesignCard key={design.id} design={design} />
            ))}
          </CardGrid>
          {pages > 1 && <Pager page={page} pages={pages} />}
        </>
      )}
    </Page>
  )
}

/**
 * The buttons to the previous and next page of designs, around where the list is.
 * @param props.page - The page shown, from 1.
 * @param props.pages - How many there are.
 */
function Pager({ page, pages }: { page: number; pages: number }) {
  return (
    <nav aria-label="Pages of designs" className="mt-8 flex items-center justify-center gap-3" data-designs-pager>
      <PageLink to={page - 1} disabled={page === 1}>
        <ChevronLeftIcon data-icon="inline-start" />
        Previous
      </PageLink>
      <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        Page {page} of {pages}
      </p>
      <PageLink to={page + 1} disabled={page === pages}>
        Next
        <ChevronRightIcon data-icon="inline-end" />
      </PageLink>
    </nav>
  )
}

/**
 * A button that opens a page of designs; the first page has a clean address.
 * @param props.to - The page, from 1.
 * @param props.disabled - Whether there is no such page.
 * @param props.children - The label.
 */
function PageLink({ to, disabled, children }: { to: number; disabled: boolean; children: React.ReactNode }) {
  if (disabled) {
    return (
      <Button variant="outline" disabled>
        {children}
      </Button>
    )
  }

  return (
    <Button variant="outline" asChild>
      <Link to={ROUTES.designs} search={{ page: to > 1 ? to : undefined }}>
        {children}
      </Link>
    </Button>
  )
}

/**
 * The cards' responsive grid.
 * @param props.children - The cards.
 */
function CardGrid({ children }: { children: React.ReactNode }) {
  return <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>
}

/**
 * One design: its rooms' photos, name, description, room count and date, and a menu to edit or
 * delete it. The photos and name open the design's page.
 * @param props.design - The design.
 */
function DesignCard({ design }: { design: Design }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null)
  // Set when a menu item opens a dialog: the closing menu then mustn't move focus back to its
  // button, or the first keys typed into the dialog would land there.
  const openingDialog = useRef(false)
  // Where the focus goes back to when a dialog closes: the menu item that opened it is gone by then.
  const menuButton = useRef<HTMLButtonElement>(null)
  const open = (which: "edit" | "delete") => {
    openingDialog.current = true
    setDialog(which)
  }
  const link = { to: ROUTES.design, params: { designId: design.id } } as const

  return (
    <li className="group overflow-hidden rounded-2xl border bg-card shadow-soft">
      <Link {...link} className="block overflow-hidden outline-none focus-visible:ring-3 focus-visible:ring-ring/50" tabIndex={-1}>
        <div className="transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none">
          <DesignCover design={design} />
        </div>
      </Link>
      <div className="flex items-start gap-2 p-4">
        <div className="min-w-0 flex-1">
          <Link {...link} className="block truncate font-medium outline-none hover:underline focus-visible:underline">
            {design.name}
          </Link>
          {design.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{design.description}</p>}
          <p className="mt-1.5 text-xs text-muted-foreground">
            {roomCount(latestPhotos(design).length)} · Saved {dateFormat.format(new Date(design.updatedAt))}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button ref={menuButton} variant="ghost" size="icon-sm" aria-label={`More for ${design.name}`}>
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={(event) => {
              if (!openingDialog.current) {
                return
              }

              openingDialog.current = false
              event.preventDefault()
            }}
          >
            <DropdownMenuItem onSelect={() => open("edit")}>
              <PencilIcon />
              Edit details
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => open("delete")}>
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <DesignDetailsDialog
        design={design}
        open={dialog === "edit"}
        onOpenChange={(next) => setDialog(next ? "edit" : null)}
        returnFocusTo={menuButton}
      />
      <DeleteDesignDialog
        design={design}
        open={dialog === "delete"}
        onOpenChange={(next) => setDialog(next ? "delete" : null)}
        returnFocusTo={menuButton}
      />
    </li>
  )
}

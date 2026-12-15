import { useState } from "react"
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { ImageOffIcon, PencilIcon, PlusIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { EmptyState } from "@/components/empty-state"
import { Page } from "@/components/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccount } from "@/features/account/api"
import { useDesign, type Design } from "@/features/designs/api"
import { DeleteDesignDialog, DesignDetailsDialog } from "@/features/designs/components"
import { DesignRoomsView } from "@/features/designs/design-rooms-view"
import { dateFormat, roomCount } from "@/features/designs/format"
import { latestPhotos } from "@/features/designs/rooms"
import { useFloors } from "@/features/floors/api"
import { useSetDesignPublic } from "@/features/gallery/api"
import { ShareToggle } from "@/features/gallery/share-toggle"
import { ApiError, errorMessage } from "@/lib/api"
import { BUILD_KIND, BUILD_STEP, HTTP_STATUS, LIMITS, MESSAGES, PATHS, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * Route `/designs/$designId`: one design with its name, description and rooms. The details can be
 * edited, rooms opened, added (a new upload) or removed, and the design deleted.
 */
export function DesignPage() {
  const { designId } = useParams({ from: "/designs/$designId" })
  const account = useAccount()
  const signedIn = account.data?.signedIn === true
  const design = useDesign(signedIn ? designId : undefined)

  if (account.isPending || (signedIn && design.isPending)) {
    return (
      <Page>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />
          ))}
        </div>
      </Page>
    )
  }

  if (!signedIn) {
    return (
      <Page>
        <EmptyState
          icon={ImageOffIcon}
          title={MESSAGES.designSignIn}
          text={MESSAGES.designsInAccount}
          action={
            <Button size="lg" asChild>
              <Link to={ROUTES.signIn} search={{ redirect: PATHS.design(designId) }}>
                {t("designs.signIn")}
              </Link>
            </Button>
          }
        />
      </Page>
    )
  }

  if (design.isError || !design.data) {
    const notFound = design.error instanceof ApiError && design.error.status === HTTP_STATUS.notFound

    return (
      <Page>
        <EmptyState
          icon={notFound ? ImageOffIcon : TriangleAlertIcon}
          title={notFound ? MESSAGES.designNotFound : MESSAGES.designLoadFailed}
          text={notFound ? MESSAGES.designMaybeDeleted : errorMessage(design.error)}
          action={
            <Button size="lg" asChild>
              <Link to={ROUTES.designs}>{t("designs.myDesigns")}</Link>
            </Button>
          }
        />
      </Page>
    )
  }

  return <DesignView design={design.data} />
}

/**
 * The design's header and its rooms.
 * @param props.design - The design.
 */
function DesignView({ design }: { design: Design }) {
  const navigate = useNavigate()
  const setPublic = useSetDesignPublic()
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null)
  const { floor: shown } = useSearch({ from: ROUTES.design })
  const floors = (useFloors().data ?? []).filter((f) => f.designId === design.id)
  const full = design.rooms.length >= LIMITS.design.rooms
  // A new room goes on the floor being looked at, while that has space.
  const current = floors.find((f) => f.id === shown) ?? floors[0]
  const floor = current && current.rooms.length < LIMITS.floor.rooms ? current.id : undefined

  return (
    <Page className="sm:py-10">
      <Breadcrumbs>
        <Link to={ROUTES.designs}>{t("designs.myDesigns")}</Link>
      </Breadcrumbs>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{design.name}</h1>
          {design.description ? (
            <p className="mt-1.5 max-w-2xl text-sm whitespace-pre-line text-muted-foreground">{design.description}</p>
          ) : (
            <p className="mt-1.5 text-sm text-muted-foreground italic">{t("designs.noDescription")}</p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            {roomCount(latestPhotos(design).length)} · {t("designs.saved", { date: dateFormat.format(new Date(design.updatedAt)) })}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5 sm:items-end">
          <div className="flex flex-wrap gap-2">
            {full ? (
              <Button disabled title={t("designs.holdsUpTo", { count: LIMITS.design.rooms })}>
                <PlusIcon data-icon="inline-start" />
                {t("designs.addRoom")}
              </Button>
            ) : (
              <Button asChild>
                <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Room, design: design.id, floor }} data-add-room>
                  <PlusIcon data-icon="inline-start" />
                  {t("designs.addRoom")}
                </Link>
              </Button>
            )}
            <ShareToggle
              isPublic={design.isPublic}
              subject="design"
              explains={t("gallery.explainsDesign")}
              pending={setPublic.isPending}
              onChange={(isPublic) => setPublic.mutateAsync({ id: design.id, isPublic })}
            />
            <Button variant="outline" onClick={() => setDialog("edit")}>
              <PencilIcon data-icon="inline-start" />
              {t("designs.editDetails")}
            </Button>
            <Button variant="destructive" onClick={() => setDialog("delete")}>
              <Trash2Icon data-icon="inline-start" />
              {t("designs.delete")}
            </Button>
          </div>
          {full ? (
            <p className="text-xs text-muted-foreground">{t("designs.fullHoldsUpTo", { count: LIMITS.design.rooms })}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t("designs.buildsRoomOr")}{" "}
              {floor ? (
                <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Room, design: design.id, floor, step: BUILD_STEP.Photo }} className="font-medium text-foreground underline-offset-4 hover:underline" data-upload-room>
                  {t("designs.startFromPhoto")}
                </Link>
              ) : (
                <Link to={ROUTES.home} search={{ design: design.id }} className="font-medium text-foreground underline-offset-4 hover:underline" data-upload-room>
                  {t("designs.startFromPhoto")}
                </Link>
              )}
              .
            </p>
          )}
        </div>
      </div>

      <DesignRoomsView design={design} floorId={shown} />

      <DesignDetailsDialog design={design} open={dialog === "edit"} onOpenChange={(open) => setDialog(open ? "edit" : null)} />
      <DeleteDesignDialog
        design={design}
        open={dialog === "delete"}
        onOpenChange={(open) => setDialog(open ? "delete" : null)}
        onDeleted={() => void navigate({ to: ROUTES.designs })}
      />
    </Page>
  )
}

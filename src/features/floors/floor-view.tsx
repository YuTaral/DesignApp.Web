import { useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { AlertTriangleIcon, LayoutGridIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { EmptyState } from "@/components/empty-state"
import { Page, PageTitle } from "@/components/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccount } from "@/features/account/api"
import { DesignPicker } from "@/features/builder/photo/design-picker"
import { useCreateDesign, useDesigns } from "@/features/designs/api"
import { NewDesignDialog } from "@/features/designs/new-design-dialog"
import { errorMessage } from "@/lib/api"
import { BUILD_KIND, MESSAGES, PATHS, ROUTES, type FloorHome } from "@/lib/constants"
import { useFloors } from "./api"
import { FloorSection } from "./floor-section"
import { t } from "@/lib/i18n"

/**
 * The Builder's floors: choose a design, then one of its floors, to arrange its rooms on the plan view and add rooms to
 * it. Floors need an account, as designs do.
 * @param props.designId - The design to show; else the floor's, else the last one worked on.
 * @param props.floorId - The floor to show; the design's first one when missing or gone.
 * @param props.home - The starter home to offer first when the design has no floor yet.
 */
export function FloorView({ designId, floorId, home }: { designId?: string; floorId?: string; home?: FloorHome }) {
  const account = useAccount()
  const signedIn = account.data?.signedIn === true
  const designs = useDesigns(signedIn)
  const query = useFloors()
  const createDesign = useCreateDesign()
  const navigate = useNavigate()
  const [naming, setNaming] = useState(false)
  const all = query.data ?? []
  const list = designs.data ?? []
  const design =
    list.find((d) => d.id === all.find((f) => f.id === floorId)?.designId) ??
    list.find((d) => d.id === designId) ??
    list.find((d) => d.id === all.at(-1)?.designId) ??
    list[0]
  const loading = account.isPending || (signedIn && (designs.isPending || query.isPending))

  /** Shows a floor of a design, or the design's first. */
  const show = (design: string | undefined, id?: string) =>
    void navigate({ to: ROUTES.build, search: { kind: BUILD_KIND.Floor, design, floor: id, home }, replace: true })

  const newDesign = (
    <NewDesignDialog
      open={naming}
      onOpenChange={setNaming}
      text={t("designs.floorsKeptTogether")}
      action={t("designs.createDesign")}
      onSave={(details) => {
        createDesign.mutate(details, {
          onSuccess: (made) => {
            setNaming(false)
            show(made.id)
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    />
  )

  return (
    <Page className="space-y-6" data-build-step="floor-plan">
      <Breadcrumbs>
        <Link to={ROUTES.build}>{t("photos.builder")}</Link>
        {design && (
          <Link to={ROUTES.design} params={{ designId: design.id }} data-floor-design>
            {design.name}
          </Link>
        )}
      </Breadcrumbs>
      <PageTitle title={t("photos.floorPlan")} description={t("photos.addRoomsToA")} />
      {account.data && !signedIn ? (
        <EmptyState
          icon={LayoutGridIcon}
          title={t("photos.signInToBuild")}
          text={t("photos.floorsBelongToYour")}
          action={
            <Button size="lg" asChild>
              <Link to={ROUTES.signIn} search={{ redirect: home ? `${PATHS.floors}&home=${home}` : PATHS.floors }} data-floor-sign-in>
                {t("photos.signIn")}
              </Link>
            </Button>
          }
        />
      ) : query.isError || designs.isError ? (
        <EmptyState
          tone="error"
          icon={AlertTriangleIcon}
          title={MESSAGES.floorsLoadFailed}
          text={t("photos.checkYourConnectionAnd")}
          action={
            <Button
              onClick={() => {
                void query.refetch()
                void designs.refetch()
              }}
            >
              {t("photos.tryAgain")}
            </Button>
          }
        />
      ) : loading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !design ? (
        <EmptyState
          icon={LayoutGridIcon}
          title={t("photos.noDesignYet")}
          text={t("photos.aDesignHoldsYour")}
          action={
            <Button size="lg" onClick={() => setNaming(true)} data-floor-new-design>
              <PlusIcon data-icon="inline-start" />
              {t("photos.newDesign")}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <DesignPicker designs={list} designId={design.id} allowFull onPick={(id) => show(id)} onNew={() => setNaming(true)} />
          <FloorSection designId={design.id} floorId={floorId} all={all} home={home} onShow={(id) => show(design.id, id)} />
        </div>
      )}
      {newDesign}
    </Page>
  )
}

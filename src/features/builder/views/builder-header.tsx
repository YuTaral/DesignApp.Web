import { Link } from "@tanstack/react-router"
import { AlertTriangleIcon, CheckIcon } from "lucide-react"
import { cn } from "cn"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { SwatchFan } from "@/components/swatch-fan"
import type { Design } from "@/features/designs/api"
import type { Floor } from "@/features/floors/types"
import { ROOM_TYPE_NAMES, ROUTES, BUILD_KIND } from "@/lib/constants"
import type { Plan } from "../types"
import { t } from "@/lib/i18n"

/**
 * The line above the builder's view: where the room sits (its design and floor, or the Builder), its name and size, and
 * whether it is saved.
 * @param props.plan - The room as shown.
 * @param props.design - The room's design, when it is in one the user may open.
 * @param props.floor - The floor the room is on, if any.
 * @param props.fromBuild - Whether the room was opened from the Builder's floor, which the floor link then goes back to.
 * @param props.saving - Whether a save is running.
 * @param props.failed - Whether the last save failed.
 * @param props.gone - Whether the room has been deleted elsewhere.
 */
export function BuilderHeader({ plan, design, floor, fromBuild, saving, failed, gone }: { plan: Plan; design: Design | undefined; floor: Floor | undefined; fromBuild: boolean; saving: boolean; failed: boolean; gone: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Breadcrumbs trailing prominent>
        {design ? (
          <Link to={ROUTES.designs}>{t("builder.myDesigns")}</Link>
        ) : (
          <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Room }} data-builder-back={floor ? undefined : ""}>
            {t("builder.builder")}
          </Link>
        )}
        {design && (
          <Link to={ROUTES.design} params={{ designId: design.id }} data-builder-back={floor ? undefined : ""}>
            {design.name}
          </Link>
        )}
        {floor && fromBuild && (
          <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Floor, floor: floor.id }} data-builder-back="" data-floor-crumb>
            {floor.name}
          </Link>
        )}
        {floor && !fromBuild && (
          <Link to={ROUTES.design} params={{ designId: floor.designId }} search={{ floor: floor.id }} data-builder-back="" data-floor-crumb>
            {floor.name}
          </Link>
        )}
      </Breadcrumbs>
      <h1 className="min-w-0 truncate font-sans text-sm font-medium tracking-normal">
        {plan.name || ROOM_TYPE_NAMES[plan.roomType]} · {plan.width} × {plan.length} {t("unit.m")}
      </h1>
      {/* A fixed width, so "Saving…", "Saved" and "Not saved" don't move the buttons beside it under the pointer. */}
      <span
        className={cn(
          "flex h-6 w-24 shrink-0 items-center justify-center gap-1 rounded-full border text-xs font-medium transition-colors",
          failed || gone ? "border-destructive/30 bg-destructive/10 text-destructive" : saving ? "border-border bg-muted text-muted-foreground" : "border-success/30 bg-success/15 text-success"
        )}
        aria-live="polite"
        data-save-state={gone ? "gone" : failed ? "failed" : saving ? "saving" : "saved"}
      >
        {failed || gone ? (
          <AlertTriangleIcon className="size-3" aria-hidden />
        ) : saving ? (
          <SwatchFan className="size-3.5" />
        ) : (
          <CheckIcon className="size-3.5" aria-hidden />
        )}
        {gone ? t("builder.saveDeleted") : failed ? t("builder.saveFailed") : saving ? t("auth.saving") : t("builder.saved")}
      </span>
    </div>
  )
}

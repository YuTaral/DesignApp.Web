import { Link } from "@tanstack/react-router"
import { ArrowLeftIcon, ImageIcon, RulerIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { UndoButtons } from "./undo-buttons"
import { ViewHint } from "./view-hint"
import { ViewTabs, type BuilderView } from "./view-tabs"
import { BUILD_KIND, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * The rows over the builder's view, centred: the view's hint, undo and redo, Room shape (on the plan only) and Generate
 * photo, then the tabs under them. On a phone Room shape shows only its icon, so the row stays one line and the tabs
 * don't move when it comes and goes.
 * @param props.view - The view shown.
 * @param props.shaping - Whether room shape mode is on.
 * @param props.canGenerate - Whether a photo can be made now.
 * @param props.fromFloor - The Builder's floor the room was opened from, which a Back to floor button returns to; none for no button.
 * @param props.onShaping - Turns room shape mode on or off.
 * @param props.onOpen - Opens a view.
 * @param props.onGenerate - Opens the photo dialog.
 */
export function BuilderToolbar({
  view,
  shaping,
  canGenerate,
  fromFloor,
  onShaping,
  onOpen,
  onGenerate,
}: {
  view: BuilderView
  shaping: boolean
  canGenerate: boolean
  fromFloor?: string
  onShaping: () => void
  onOpen: (view: BuilderView) => void
  onGenerate: () => void
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <ViewHint focus={view === "plan" && shaping ? "shape" : view} />
        <UndoButtons />
        {view === "plan" && (
          <Button
            variant={shaping ? "default" : "outline"}
            aria-pressed={shaping}
            data-shape-toggle
            onClick={onShaping}
          >
            <RulerIcon data-icon="inline-start" />
            <span className="max-sm:sr-only">{shaping ? t("builder.doneShaping") : t("builder.roomShape")}</span>
          </Button>
        )}
        {fromFloor && (
          <Button variant="outline" asChild>
            <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Floor, floor: fromFloor }} data-back-to-floor>
              <ArrowLeftIcon data-icon="inline-start" />
              <span className="max-sm:sr-only">{t("builder.backToFloor")}</span>
            </Link>
          </Button>
        )}
        <Button disabled={!canGenerate} onClick={onGenerate}>
          <ImageIcon data-icon="inline-start" />
          {t("builder.generatePhoto")}
        </Button>
      </div>
      <ViewTabs view={view} onOpen={onOpen} />
    </div>
  )
}

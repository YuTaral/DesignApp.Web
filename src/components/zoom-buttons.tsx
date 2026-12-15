import type { ReactNode } from "react"
import { MaximizeIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { LIMITS } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * The zoom out, zoom in and fit buttons, in the bottom right corner of the view they zoom (which must be positioned).
 * @param props.zoom - The zoom now (1 shows the whole picture).
 * @param props.onStep - Zooms in (true) or out (false).
 * @param props.onFit - Shows the whole picture again.
 * @param props.fitLabel - What the fit button says to screen readers.
 * @param props.below - More of the view's own controls, in the same bar under these (so nothing else covers the view).
 */
export function ZoomButtons({
  zoom,
  onStep,
  onFit,
  fitLabel,
  below,
}: {
  zoom: number
  onStep: (zoomIn: boolean) => void
  onFit: () => void
  fitLabel: string
  below?: ReactNode
}) {
  return (
    <div
      className="absolute right-2 bottom-2 flex flex-col items-stretch gap-0.5 rounded-xl bg-background/85 p-0.5 shadow-soft backdrop-blur sm:right-3 sm:bottom-3 sm:gap-1 sm:p-1"
      data-zoom-buttons
      data-zoom={zoom}
    >
      <div className="flex justify-end gap-0.5 sm:gap-1">
        <Button variant="ghost" size="icon" className="max-sm:size-7" aria-label={t("zoom.out")} disabled={zoom <= LIMITS.zoom.min} onClick={() => onStep(false)} data-zoom-out>
          <ZoomOutIcon />
        </Button>
        <Button variant="ghost" size="icon" className="max-sm:size-7" aria-label={t("zoom.in")} disabled={zoom >= LIMITS.zoom.max} onClick={() => onStep(true)} data-zoom-in>
          <ZoomInIcon />
        </Button>
        <Button variant="ghost" size="icon" className="max-sm:size-7" aria-label={fitLabel} disabled={zoom === 1} onClick={onFit} data-zoom-fit>
          <MaximizeIcon />
        </Button>
      </div>
      {below}
    </div>
  )
}

import { useState } from "react"
import { InfoIcon } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { InspectorFocus } from "../inspector/inspector"
import { t } from "@/lib/i18n"
import { type MessageKey } from "@/lib/i18n"

/** How each view works, as its info icon says. */
const VIEW_HINTS = {
  plan: "builder.hintPlan",
  shape: "builder.hintShape",
  wall: "builder.hintWall",
  ceiling: "builder.hintCeiling",
  "3d": "builder.hint3d",
} as const satisfies Record<InspectorFocus, MessageKey>

/**
 * A blue "i" by the view's tabs that says how the view works: shown on hover and keyboard focus, and on a click or tap
 * (a phone has no hover), until the pointer leaves or a tap lands elsewhere.
 * @param props.focus - The view shown (the plan while its shape is edited counts as its own).
 */
export function ViewHint({ focus }: { focus: InspectorFocus }) {
  const [open, setOpen] = useState(false)

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={t("builder.howThisViewWorks")}
          className="inline-flex size-8 items-center justify-center rounded-full text-info outline-none hover:bg-info/10 focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={(event) => {
            // The tooltip itself would close on a click; a tap is the phone's way to open it.
            event.preventDefault()
            setOpen(true)
          }}
          data-view-hint={focus}
        >
          <InfoIcon className="size-5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" collisionPadding={8} className="max-w-sm text-sm leading-snug" data-view-hint-text>
        {t(VIEW_HINTS[focus])}
      </TooltipContent>
    </Tooltip>
  )
}

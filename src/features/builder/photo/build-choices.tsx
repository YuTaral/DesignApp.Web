import { ArrowRightIcon, BoxIcon, ImageIcon, LayoutGridIcon, type LucideIcon } from "lucide-react"

import { BUILD_KIND, BUILD_STEP } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"

/** The two ways to start, each with what it does. */
export const STARTS = [
  {
    step: BUILD_STEP.Design,
    icon: BoxIcon,
    title: "builder.startScratch",
    text: "builder.startScratchText",
    action: "builder.chooseADesign",
  },
  {
    step: BUILD_STEP.Photo,
    icon: ImageIcon,
    title: "builder.startFromPhoto",
    text: "photos.theAiReadsThe2",
    action: "builder.uploadAPhoto",
  },
] as const

/** What the Builder builds, chosen first. */
export const KINDS = [
  {
    kind: BUILD_KIND.Room,
    icon: BoxIcon,
    title: "builder.room",
    text: "builder.kindRoomText",
    action: "builder.buildARoom",
  },
  {
    kind: BUILD_KIND.Floor,
    icon: LayoutGridIcon,
    title: "builder.floor",
    text: "builder.kindFloorText",
    action: "builder.openFloorPlan",
  },
] as const

/**
 * A large card for one way to go on: an icon, a title, what it does and the action's words.
 * @param props.icon - The icon.
 * @param props.title - Its name.
 * @param props.text - What it does.
 * @param props.action - The action's words.
 * @param props.disabled - Whether it can't be chosen yet.
 * @param props.onClick - Chooses it.
 */
export function ChoiceCard({
  icon: Icon,
  title,
  text,
  action,
  disabled,
  onClick,
  ...hooks
}: {
  icon: LucideIcon
  title: MessageKey
  text: MessageKey
  action: MessageKey
  disabled?: boolean
  onClick: () => void
} & Record<`data-${string}`, string>) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex flex-col gap-3 rounded-2xl border bg-card p-6 text-left shadow-soft outline-none transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:border-border disabled:hover:shadow-soft"
      {...hooks}
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="font-heading text-xl font-semibold tracking-tight">{t(title)}</span>
      <span className="text-sm text-pretty text-muted-foreground">{t(text)}</span>
      <span className="mt-auto flex items-center gap-1.5 pt-2 text-sm font-medium text-primary">
        {t(action)}
        <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </button>
  )
}

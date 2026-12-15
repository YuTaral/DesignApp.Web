import { ArrowRightIcon, BoxIcon, ImageIcon, LayoutGridIcon, type LucideIcon } from "lucide-react"

import { BUILD_KIND, BUILD_STEP } from "@/lib/constants"

/** The two ways to start, each with what it does. */
export const STARTS = [
  {
    step: BUILD_STEP.Design,
    icon: BoxIcon,
    title: "Build from scratch",
    text: "Start with an empty room, edit a suggested layout or let AI design the room from your measurements.",
    action: "Choose a design",
  },
  {
    step: BUILD_STEP.Photo,
    icon: ImageIcon,
    title: "Start from a photo",
    text: "Upload a photo of a room: the AI reads it into a 3D plan you can rearrange, refurnish and restyle, then photograph again.",
    action: "Upload a photo",
  },
] as const

/** What the Builder builds, chosen first. */
export const KINDS = [
  {
    kind: BUILD_KIND.Room,
    icon: BoxIcon,
    title: "Room",
    text: "Build one room in 3D, from scratch or from a photo, then photograph it.",
    action: "Build a room",
  },
  {
    kind: BUILD_KIND.Floor,
    icon: LayoutGridIcon,
    title: "Floor",
    text: "Put your rooms side by side on one plan view, and add new ones to it.",
    action: "Open the floor plan",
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
  title: string
  text: string
  action: string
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
      <span className="font-heading text-xl font-semibold tracking-tight">{title}</span>
      <span className="text-sm text-pretty text-muted-foreground">{text}</span>
      <span className="mt-auto flex items-center gap-1.5 pt-2 text-sm font-medium text-primary">
        {action}
        <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </button>
  )
}

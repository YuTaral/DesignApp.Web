import type { ReactNode } from "react"
import { cn } from "cn"

import { useSlidingPill } from "@/components/use-sliding-pill"

/**
 * A row of tabs with a highlight that slides under the chosen one.
 * @param props.label - What the tabs choose, for screen readers.
 * @param props.tabs - Each tab's id and name.
 * @param props.value - The chosen tab's id.
 * @param props.onPick - Chooses a tab.
 * @param props.editing - Shown in place of the chosen tab (a name being changed), without the highlight.
 */
export function PillTabs({
  label,
  tabs,
  value,
  onPick,
  editing,
}: {
  label: string
  tabs: { id: string; name: string }[]
  value: string
  onPick: (id: string) => void
  editing?: ReactNode
}) {
  const { row, pill, sliding } = useSlidingPill(`[data-pill-tab="${value}"]`)

  return (
    <div ref={row} role="tablist" aria-label={label} className="relative flex max-w-full flex-wrap items-center gap-0.5 rounded-xl border bg-card p-0.5 shadow-soft">
      {pill && !editing && (
        <span
          aria-hidden
          className={cn("absolute rounded-lg bg-primary shadow-soft", sliding && "transition-all duration-300 ease-out motion-reduce:transition-none")}
          style={pill}
        />
      )}
      {tabs.map((tab) =>
        tab.id === value && editing ? (
          <span key={tab.id}>{editing}</span>
        ) : (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === value}
            className={cn(
              "relative h-7 max-w-44 truncate rounded-lg px-3 text-sm font-medium outline-none transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95",
              tab.id === value ? "text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
            data-pill-tab={tab.id}
            onClick={() => onPick(tab.id)}
          >
            {tab.name}
          </button>
        )
      )}
    </div>
  )
}

import { ArmchairIcon, BoxIcon, WandSparklesIcon } from "lucide-react"

import { LAYOUT, type LayoutMode } from "@/lib/constants"

const choices = {
  [LAYOUT.Empty]: {
    title: "Empty", Icon: BoxIcon,
    text: "Start with just the walls and floor. Add doors, windows and furniture yourself.",
  },
  [LAYOUT.Suggested]: {
    title: "Suggested layout", Icon: ArmchairIcon,
    text: "Start with doors, windows and furniture arranged to fit your room. Edit the layout and save exact 3D views.",
  },
  [LAYOUT.Automatic]: {
    title: "Automatic", Icon: WandSparklesIcon,
    text: "Choose a style and color palette. AI will furnish your room in the photos. The 3D plan stays empty.",
  },
}

/** A single keyboard-accessible choice. Switching options never creates a room. */
export function LayoutChoice({ value, onChange }: { value: LayoutMode; onChange: (mode: LayoutMode) => void }) {
  return (
    <fieldset className="min-w-0 max-w-2xl space-y-4 rounded-2xl border bg-card p-3 shadow-soft sm:p-5">
      <legend className="sr-only">Starting layout</legend>
      <div className="grid grid-cols-3 gap-1.5">
        {Object.values(LAYOUT).map((mode) => {
          const { title, Icon } = choices[mode]

          return (
            <label key={mode} className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border px-1 py-3 text-center text-xs font-medium text-muted-foreground hover:bg-muted has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring sm:flex-row sm:text-sm">
              <input type="radio" name="layout" value={mode} checked={value === mode} onChange={() => onChange(mode)}
                className="sr-only" data-layout={mode} aria-describedby="layout-description" />
              <Icon className="size-5 shrink-0" aria-hidden />
              {title}
            </label>
          )
        })}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground" id="layout-description" aria-live="polite">{choices[value].text}</p>
    </fieldset>
  )
}

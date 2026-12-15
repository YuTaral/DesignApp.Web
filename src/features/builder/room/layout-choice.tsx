import { ArmchairIcon, BoxIcon, WandSparklesIcon } from "lucide-react"

import { LAYOUT, type LayoutMode } from "@/lib/constants"
import { t } from "@/lib/i18n"

const choices = {
  [LAYOUT.Empty]: {
    title: "builder.layoutEmpty", Icon: BoxIcon,
    text: "builder.layoutEmptyText",
  },
  [LAYOUT.Suggested]: {
    title: "builder.layoutSuggested", Icon: ArmchairIcon,
    text: "builder.layoutSuggestedText",
  },
  [LAYOUT.Automatic]: {
    title: "builder.layoutAutomatic", Icon: WandSparklesIcon,
    text: "builder.layoutAutomaticText",
  },
} as const

/** A single keyboard-accessible choice. Switching options never creates a room. */
export function LayoutChoice({ value, onChange }: { value: LayoutMode; onChange: (mode: LayoutMode) => void }) {
  return (
    <fieldset className="min-w-0 max-w-2xl space-y-4 rounded-2xl border bg-card p-3 shadow-soft sm:p-5">
      <legend className="sr-only">{t("builder.startingLayout")}</legend>
      <div className="relative isolate grid grid-cols-3">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-1/3 px-0.5 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
          style={{ transform: "translateX(" + Object.values(LAYOUT).indexOf(value) * 100 + "%)" }}>
          <div className="h-full rounded-xl border border-primary bg-accent shadow-soft" />
        </div>
        {Object.values(LAYOUT).map((mode) => {
          const { title, Icon } = choices[mode]

          return (
            <label key={mode} className="group mx-0.5 flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border px-1 py-3 text-center text-xs font-medium text-muted-foreground motion-safe:transition-colors hover:bg-muted has-checked:border-transparent has-checked:hover:bg-transparent has-checked:text-accent-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring sm:flex-row sm:text-sm">
              <input type="radio" name="layout" value={mode} checked={value === mode} onChange={() => onChange(mode)}
                className="sr-only" data-layout={mode} aria-describedby="layout-description" />
              <Icon className="size-5 shrink-0 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-has-checked:scale-110" aria-hidden />
              {t(title)}
            </label>
          )
        })}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground" id="layout-description" aria-live="polite">
        <span key={value} className="block motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">{t(choices[value].text)}</span>
      </p>
    </fieldset>
  )
}

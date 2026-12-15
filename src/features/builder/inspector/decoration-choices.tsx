import { BUILDER } from "@/lib/constants"
import { PanelSection } from "./panel-section"
import { t, tn } from "@/lib/i18n"

/** Keep saved and preset accessories available even after deselection, including names outside the catalog. */
export function DecorationChoices({ options = [], original = [], selected = [], onChange }: {
  options?: string[]
  original?: string[]
  selected?: string[]
  onChange: (names: string[]) => void
}) {
  const choices = new Map([...options, ...original].map((name) => [name.toLowerCase(), name]))

  if (!choices.size) {
    return null
  }

  return (
    <div className="rounded-xl border px-3 py-2">
      <PanelSection name="decorations" title={t("builder.decorations")} summary={selected.length ? selected.map(tn).join(", ") : t("builder.none")}
        hint={t("builder.addedToYourPhotos")} defaultOpen>
        <div className="flex flex-wrap gap-2">
          {[...choices.values()].map((name) => {
            const checked = selected.includes(name)

            return (
              <label key={name} className="flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-disabled:opacity-50">
                <input type="checkbox" className="size-4 shrink-0 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                  checked={checked} disabled={!checked && selected.length >= BUILDER.maxDecorations}
                  onChange={() => onChange(checked ? selected.filter((item) => item !== name) : [...selected, name])} />
                <span className="wrap-anywhere first-letter:uppercase">{tn(name)}</span>
              </label>
            )
          })}
        </div>
      </PanelSection>
    </div>
  )
}

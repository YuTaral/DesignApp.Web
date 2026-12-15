import { useState } from "react"
import { SearchIcon } from "lucide-react"
import { cn } from "cn"

import { Input } from "@/components/ui/input"
import { RAL_FAMILIES } from "@/lib/constants"
import type { Paint } from "./api"
import { matchesPaint } from "./paint-math"
import { t, type MessageKey } from "@/lib/i18n"

/**
 * The real paints, searchable by code or name and grouped by RAL family (the code's first digit).
 * @param props.paints - The paints to choose from.
 * @param props.label - What the paint is for, for the radio group.
 * @param props.selected - The reference of the paint in use, if any.
 * @param props.onPick - Takes a paint.
 */
export function PaintPicker({
  paints,
  label,
  selected,
  onPick,
}: {
  paints: readonly Paint[]
  label: string
  selected: string | undefined
  onPick: (paint: Paint) => void
}) {
  const [query, setQuery] = useState("")
  const matching = paints.filter((paint) => matchesPaint(paint, query))
  const families = new Map<string, Paint[]>()

  for (const paint of matching) {
    const family = paint.code.replace(/\D/g, "").charAt(0)

    families.set(family, [...(families.get(family) ?? []), paint])
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("builder.codeOrNameSuch")}
          aria-label={t("builder.searchRal", { label: label.toLowerCase() })}
          className="pl-8"
        />
      </div>
      <div role="radiogroup" aria-label={t("paint.ralColor", { label })} className="max-h-64 space-y-3 overflow-y-auto p-1" data-paint-grid>
        {matching.length === 0 && <p className="text-sm text-muted-foreground">{t("paint.noMatch", { query: query.trim() })}</p>}
        {[...families].map(([family, members]) => (
          <div key={family} className="space-y-1.5">
            <p className="text-xs text-muted-foreground">{family in RAL_FAMILIES ? t(`paint.family${family}` as MessageKey) : t("paint.other")}</p>
            <div className="grid grid-cols-8 gap-1.5">
              {members.map((paint) => (
                <button
                  key={paint.ref}
                  type="button"
                  role="radio"
                  aria-checked={selected === paint.ref}
                  aria-label={`${paint.code} ${paint.name}`}
                  title={`${paint.code} ${paint.name}`}
                  data-paint={paint.ref}
                  onClick={() => onPick(paint)}
                  className={cn(
                    "aspect-square rounded-md border shadow-soft outline-none transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50",
                    selected === paint.ref && "ring-2 ring-primary ring-offset-2 ring-offset-card"
                  )}
                  style={{ backgroundColor: paint.color }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

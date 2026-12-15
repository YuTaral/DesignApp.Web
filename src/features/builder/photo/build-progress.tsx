import { cn } from "cn"
import { t } from "@/lib/i18n"

/** Automatic rooms skip finishes and go straight from dimensions to photo styling. */
export function BuildProgress({ step, automatic }: { step: 1 | 2 | 3; automatic: boolean }) {
  const steps = automatic ? [t("builder.design"), t("builder.stepRoomSize")] : [t("builder.design"), t("builder.walls"), t("builder.floor")]

  return (
    <ol className={cn("grid max-w-md gap-2", automatic ? "grid-cols-2" : "grid-cols-3")} aria-label={t("builder.stepOf", { step, total: steps.length })} data-build-progress>
      {steps.map((name, index) => {
        const done = index < step
        const current = index === step - 1

        return (
          <li key={name} className="space-y-1.5" aria-current={current ? "step" : undefined}>
            <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
              <span className={cn("block h-full rounded-full bg-primary", done ? "w-full" : "w-0")} data-build-progress-fill={index} />
            </span>
            <span className={cn("block text-xs", current ? "font-medium text-foreground" : "text-muted-foreground")}>{name}</span>
          </li>
        )
      })}
    </ol>
  )
}

import { useId, useRef, type ReactNode } from "react"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { cn } from "cn"

import { t } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

/** Non-linear editor steps. Keep the fields mounted so switching preserves drafts and expanded groups. */
export function EditorSteps({ steps, active, onStep, label }: {
  steps: { title: string; body: ReactNode }[]
  active: number
  onStep: (index: number) => void
  label: string
}) {
  const id = useId()
  const top = useRef<HTMLDivElement>(null)
  const current = Math.min(active, steps.length - 1)
  const go = (index: number) => {
    const group = top.current
    const start = group?.parentElement

    onStep(index)

    if (group) {
      group.querySelectorAll("button")[index]?.focus({ preventScroll: true })

      if (start && start.getBoundingClientRect().top < group.getBoundingClientRect().top) {
        start.scrollIntoView({ block: "start" })
      } else {
        group.scrollIntoView({ block: "nearest" })
      }
    }
  }

  return (
    <div className="min-w-0 space-y-4 max-lg:in-[aside]:scroll-mt-14" data-editor-steps={label}>
      <div ref={top} role="group" aria-label={label} className="sticky top-0 z-10 grid auto-cols-fr grid-flow-col gap-1 bg-background py-1 in-[aside]:bg-card max-lg:in-[aside]:top-14">
        {steps.map(({ title }, index) => (
          <Button type="button" key={title} variant="ghost" aria-pressed={index === current} aria-controls={id + index}
            id={id + "-step-" + index} onClick={() => go(index)} data-editor-step={index + 1}
            className={cn("h-auto min-h-11 min-w-0 flex-wrap gap-1.5 border px-1 max-[360px]:flex-col max-[360px]:gap-1 py-2 text-xs whitespace-normal",
              index === current ? "border-primary bg-accent text-accent-foreground hover:bg-accent" : "border-border text-muted-foreground")}>
            <span className={cn("grid size-5 place-items-center rounded-full tabular-nums",
              index === current ? "bg-primary text-primary-foreground" : "bg-muted")}>{index + 1}</span>
            {title}
          </Button>
        ))}
      </div>
      {steps.map(({ title, body }, index) => (
        <section key={title} hidden={index !== current} id={id + index} aria-labelledby={id + "-step-" + index}
          className="min-w-0 space-y-4" data-editor-panel={index + 1}>
          {body}
        </section>
      ))}
      <div className="flex items-center justify-between gap-2">
        {current > 0 && (
          <Button type="button" variant="ghost" onClick={() => go(current - 1)} data-editor-back>
            <ArrowLeftIcon data-icon="inline-start" />{t("builder.back")}
          </Button>
        )}
        {current < steps.length - 1 && (
          <Button type="button" variant="outline" className="ml-auto" onClick={() => go(current + 1)} data-editor-next>
            {t("builder.stepNext", { title: steps[current + 1].title })}<ArrowRightIcon data-icon="inline-end" />
          </Button>
        )}
      </div>
    </div>
  )
}

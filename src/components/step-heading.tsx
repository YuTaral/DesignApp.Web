import type { ReactNode } from "react"

/**
 * A numbered step's heading in a dialog: the number in an accent circle, then the title.
 * @param props.number - The step's number.
 * @param props.children - The title.
 * @param props.hint - A short muted note after the title, such as "optional".
 */
export function StepHeading({ number, children, hint }: { number: number; children: ReactNode; hint?: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold">
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums" aria-hidden>
        {number}
      </span>
      {children}
      {hint && <span className="font-normal text-muted-foreground">{hint}</span>}
    </h3>
  )
}

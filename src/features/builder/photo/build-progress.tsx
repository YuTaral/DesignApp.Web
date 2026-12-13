import { cn } from "cn"

/** Build a room's three steps, as the progress bar names them. */
const STEPS = ["Walls", "Floor", "Design"] as const

/**
 * Build a room's progress: three bars, filled up to the current step, with their names. Each fill is its own view
 * transition part (index.css), so on the next step it grows rather than just appearing.
 * @param props.step - The current step: 1 the walls, 2 the floor, 3 the design.
 */
export function BuildProgress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <ol className="grid max-w-md grid-cols-3 gap-2" aria-label={`Step ${step} of ${STEPS.length}`} data-build-progress>
      {STEPS.map((name, index) => {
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

import type { BuildMotion } from "@/lib/constants"

/**
 * Changes Build a room's step with its animation (index.css): marks the page with the direction
 * (`<html data-build-motion>`), runs the change inside a view transition, and takes the mark off when the animation
 * ends. A transition the browser skips or cuts short (another click while it plays, or no support) only loses its
 * animation: the step still changes, and nothing is reported as an error.
 * @param motion - Forward, back, or into the floor plan.
 * @param change - Goes to the step (a navigation).
 * @returns When the step has changed.
 */
export async function changeBuildStep(motion: BuildMotion, change: () => Promise<void>) {
  const root = document.documentElement

  if (typeof document.startViewTransition !== "function") {
    await change()

    return
  }

  root.dataset.buildMotion = motion

  const transition = document.startViewTransition(change)

  transition.ready.catch(() => undefined)
  void transition.finished
    .catch(() => undefined)
    .finally(() => {
      if (root.dataset.buildMotion === motion) {
        delete root.dataset.buildMotion
      }
    })
  await transition.updateCallbackDone
}

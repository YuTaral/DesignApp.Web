import { useState } from "react"

import type { Plan } from "../types"
import { isWallItem, useBuilderStore } from "../room/builder-store"
import type { BuilderView } from "../views/view-tabs"

/**
 * Which part of the builder is shown: the view (plan, wall, ceiling or 3D), which wall the Wall tab shows, and room
 * shape mode on the plan. Choosing a window or door shows its wall, and moving between views lets go of a selection
 * that doesn't belong there.
 * @param plan - The room as shown.
 * @returns The state, and the handlers that change it.
 */
export function useBuilderView(plan: Plan) {
  const [view, setView] = useState<BuilderView>("plan")
  // Room shape mode on the plan: the walls are edited instead of the objects.
  const [shaping, setShaping] = useState(false)
  const [wall, setWall] = useState<number>(plan.view)
  const { selected, select } = useBuilderStore()
  const opening = plan.items[selected]
  const openingWall = opening && isWallItem(opening) ? opening.wall : null

  // Choosing a window or door shows its wall, where it is placed exactly (adjusted while rendering, when the
  // selection changes).
  const [shownFor, setShownFor] = useState({ selected, wall: openingWall })

  if (shownFor.selected !== selected || shownFor.wall !== openingWall) {
    setShownFor({ selected, wall: openingWall })

    if (openingWall !== null) {
      setWall(openingWall)
      setView("wall")
    }
  }

  /**
   * Opens a tab; on the Wall tab an object selected on the floor is let go, so the right column shows the wall's.
   * @param next - The tab.
   */
  const open = (next: BuilderView) => {
    if ((next === "wall" && opening && !isWallItem(opening)) || (next === "ceiling" && opening)) {
      select(-1)
    }

    // Room shape mode belongs to the plan: coming back (as Add a floor area in 3D does) shows the objects.
    if (next !== "plan") {
      setShaping(false)
    }

    setView(next)
  }

  /**
   * Shows another wall; a window or door selected on the wall left behind is let go.
   * @param next - The wall.
   */
  const showWall = (next: number) => {
    if (openingWall !== null && openingWall !== next) {
      select(-1)
    }

    setWall(next)
  }

  return { view, wall, shaping, setShaping, open, showWall, selected, select, opening }
}

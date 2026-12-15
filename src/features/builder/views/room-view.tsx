import { useRef, useState } from "react"

import { ModeToggle } from "@/components/mode-toggle"
import { PaintFirst } from "@/components/paint-first"
import type { Plan } from "../types"
import { OrbitView } from "./orbit-view"
import type { OrbitPose } from "../scene/room-orbit"
import { View3d } from "./view-3d"

/** The 3D view's camera modes. */
const MODES = [
  { id: "photo", name: "Photo" },
  { id: "orbit", name: "Orbit" },
] as const

/**
 * Switches the interactive room between its photo framing and an independent inspection camera.
 * @param props.plan - The current room.
 */
export function RoomView({ plan }: { plan: Plan }) {
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("photo")
  const pose = useRef<OrbitPose | null>(null)

  return (
    <div className="absolute inset-2 flex flex-col gap-1">
      <ModeToggle label="3D camera mode" modes={[...MODES]} value={mode} onPick={setMode} data="camera-mode" />
      <div className="relative min-h-0 flex-1">
        <PaintFirst key={mode} label={mode === "orbit" ? "Opening the orbit view" : "Opening the photo view"}>
          {mode === "orbit" ? <OrbitView subject={plan} pose={pose} /> : <View3d plan={plan} />}
        </PaintFirst>
      </div>
    </div>
  )
}

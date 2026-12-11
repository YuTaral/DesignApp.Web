import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import type { Plan } from "../types"
import { OrbitView } from "./orbit-view"
import type { OrbitPose } from "../scene/room-orbit"
import { View3d } from "./view-3d"

/**
 * Switches the interactive room between its photo framing and an independent inspection camera.
 * @param props.plan - The current room.
 */
export function RoomView({ plan }: { plan: Plan }) {
  const [orbit, setOrbit] = useState(false)
  const pose = useRef<OrbitPose | null>(null)

  return (
    <div className="absolute inset-2 flex flex-col gap-1">
      <div className="mx-auto flex rounded-full border bg-card p-0.5" role="group" aria-label="3D camera mode">
        <Button type="button" variant={orbit ? "ghost" : "secondary"} className="h-10 rounded-full px-4" aria-pressed={!orbit} onClick={() => setOrbit(false)} data-camera-mode="photo">Photo</Button>
        <Button type="button" variant={orbit ? "secondary" : "ghost"} className="h-10 rounded-full px-4" aria-pressed={orbit} onClick={() => setOrbit(true)} data-camera-mode="orbit">Orbit</Button>
      </div>
      <div className="relative min-h-0 flex-1">
        {orbit ? <OrbitView plan={plan} pose={pose} /> : <View3d plan={plan} />}
      </div>
    </div>
  )
}

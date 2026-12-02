import { useCallback, useEffect, useRef, useState } from "react"

import { loadModels, modelsLoaded } from "./models-3d"
import { PlanScene } from "./scene-3d"

/**
 * A 3D renderer for a canvas, which lives as long as the canvas does. It starts loading the real furniture models, and
 * says when they are in, so a view drawn without them is drawn again.
 * @returns `canvasRef` for the canvas, `sceneRef` holding the renderer once it is made, whether it couldn't be made
 *   (no WebGL), and whether the real models are loaded.
 */
export function usePlanScene() {
  const sceneRef = useRef<PlanScene | null>(null)
  const [failed, setFailed] = useState(false)
  const [modelsReady, setModelsReady] = useState(modelsLoaded)

  const canvasRef = useCallback((canvas: HTMLCanvasElement | null) => {
    sceneRef.current?.dispose()
    sceneRef.current = null

    if (!canvas) {
      return
    }

    try {
      sceneRef.current = new PlanScene(canvas)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    let live = true

    void loadModels().then(() => {
      if (live) {
        setModelsReady(true)
      }
    })

    return () => {
      live = false
    }
  }, [])

  return { canvasRef, sceneRef, failed, modelsReady }
}

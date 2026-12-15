import { useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"

import { DotLoader } from "@/components/dot-loader"
import { uploadRoom } from "@/features/rooms/api"
import { PhotoDropzone } from "@/features/upload/photo-dropzone"
import { errorMessage } from "@/lib/api"
import { AI_MODE, type AiMode } from "@/lib/constants"
import { buildPlanFromRoom } from "../api"
import type { DesignChoice } from "../types"
import { useOpenPhotoPlan } from "../hooks/use-open-photo-plan"
import { t } from "@/lib/i18n"

/**
 * Building a room from a photo (the reverse of building one and photographing it): the photo is uploaded, the AI reads
 * it into a room plan, and the plan opens in the builder, seen from where the photo was taken, with the photo beside
 * the 3D view. Says what was left out, if anything.
 * @param props.ai - The AI to read it with; the API's default when missing.
 * @param props.choice - The design its photos go into, or a new one.
 * @param props.floorId - The floor the room goes on, when it was started from one.
 */
export function PhotoStart({ ai, choice, floorId }: { ai?: AiMode; choice: DesignChoice; floorId?: string }) {
  const openPlan = useOpenPhotoPlan(floorId)
  const [progress, setProgress] = useState<number | null>(null)
  const abort = useRef<AbortController | null>(null)
  const build = useMutation({
    mutationFn: async (file: File) => {
      abort.current = new AbortController()
      const room = await uploadRoom(file, { onProgress: setProgress, signal: abort.current.signal, ai })

      setProgress(null)

      return await buildPlanFromRoom(room.id, choice)
    },
    onMutate: () => {
      setProgress(0)
    },
    onSuccess: openPlan,
    onError: (error) => {
      setProgress(null)

      if (error instanceof DOMException && error.name === "AbortError") {
        return
      }

      toast.error(errorMessage(error))
    },
  })
  const reading = build.isPending && progress === null

  if (reading) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-8 text-center" role="status" data-reading-photo>
        <DotLoader label={t("home.readingTheRoom")} />
        <p className="font-medium">{t("home.readingTheRoom2")}</p>
        <p className="text-sm text-muted-foreground">{t("home.theAiIsMeasuring")}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3" data-photo-start>
      <PhotoDropzone onSelect={(file) => build.mutate(file)} progress={progress} onCancel={() => abort.current?.abort()} />
      {ai === AI_MODE.Real && <p className="text-sm text-muted-foreground">{t("home.usesTheRealAi")}</p>}
      {ai === AI_MODE.Fake && (
        <p className="text-sm text-muted-foreground">
          {t("home.usesTheFakeAi")}
        </p>
      )}
    </div>
  )
}

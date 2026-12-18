import { useRef, type RefObject } from "react"
import { CameraIcon, ImageUpIcon } from "lucide-react"
import { toast } from "sonner"

import { cn } from "cn"

import { useAccount } from "@/features/account/api"
import { Button } from "@/components/ui/button"
import { LIMITS, MESSAGES } from "@/lib/constants"
import { isPhotoFile } from "@/lib/photo-file"
import { useProductSession } from "./product-session"
import { t } from "@/lib/i18n"

/**
 * "Upload": picks a photo and opens the Upload screen to mark the products in it. Signed-out visitors are asked to sign in.
 * @param props.className - Extra classes for the button.
 * @param props.onPicked - Called once the photo is chosen and the Upload screen opens (a dialog holding the button closes itself).
 */
export function UploadProductButton({ className, onPicked }: { className?: string; onPicked?: () => void }) {
  const account = useAccount()
  const input = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)

  const choose = (from: RefObject<HTMLInputElement | null>) => {
    if (!account.data?.signedIn) {
      toast.error(MESSAGES.productSignIn)

      return
    }

    from.current?.click()
  }

  const picked = (files: FileList | null) => {
    const chosen = files?.[0]

    for (const field of [input.current, camera.current]) {
      if (field) {
        field.value = ""
      }
    }

    if (!chosen) {
      return
    }

    // Some systems report no type for a file (isPhotoFile reads its ending); the API checks what the bytes really are.
    if (!chosen.type.startsWith("image/") && !isPhotoFile(chosen)) {
      toast.error(MESSAGES.wrongFileType)
    } else if (chosen.size > LIMITS.photoBytes) {
      toast.error(MESSAGES.fileTooLarge)
    } else {
      useProductSession.getState().open({ kind: "upload", file: chosen })
      onPicked?.()
    }
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" className={cn("min-w-0 flex-1 border-primary dark:border-primary", className)} onClick={() => choose(input)} data-upload-product>
        <ImageUpIcon data-icon="inline-start" />
        {t("builder.upload")}
      </Button>
      {/* On a phone, a second button opens the camera straight away. */}
      <Button variant="outline" className="border-primary sm:hidden dark:border-primary" onClick={() => choose(camera)} data-take-product-photo>
        <CameraIcon data-icon="inline-start" />
        {t("home.takePhoto")}
      </Button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => picked(e.target.files)} data-upload-product-input />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => picked(e.target.files)} data-take-product-input />
    </div>
  )
}

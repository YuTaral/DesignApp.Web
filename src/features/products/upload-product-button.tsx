import { useRef } from "react"
import { CameraIcon } from "lucide-react"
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

  const choose = () => {
    if (!account.data?.signedIn) {
      toast.error(MESSAGES.productSignIn)

      return
    }

    input.current?.click()
  }

  const picked = (files: FileList | null) => {
    const chosen = files?.[0]

    if (input.current) {
      input.current.value = ""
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
    <>
      <Button variant="outline" className={cn("border-primary dark:border-primary", className)} onClick={choose} data-upload-product>
        <CameraIcon data-icon="inline-start" />
        {t("builder.upload")}
      </Button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => picked(e.target.files)} data-upload-product-input />
    </>
  )
}

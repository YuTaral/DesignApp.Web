import { useRef, useState } from "react"
import { CameraIcon } from "lucide-react"
import { toast } from "sonner"

import { useAccount } from "@/features/account/api"
import { Button } from "@/components/ui/button"
import { LIMITS, MESSAGES } from "@/lib/constants"
import { isPhotoFile } from "@/lib/photo-file"
import { MarkDialog } from "./mark-dialog"

/**
 * "Upload": picks a photo and opens the dialog to mark the products in it. Signed-out visitors are asked to sign in.
 * @param props.className - Extra classes for the button.
 */
export function UploadProductButton({ className }: { className?: string }) {
  const account = useAccount()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)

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
      setFile(chosen)
    }
  }

  return (
    <>
      <Button className={className} onClick={choose} data-upload-product>
        <CameraIcon data-icon="inline-start" />
        Upload
      </Button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => picked(e.target.files)} data-upload-product-input />
      {file && <MarkDialog file={file} onClose={() => setFile(null)} />}
    </>
  )
}

import { useMutation } from "@tanstack/react-query"
import { LockIcon, WandSparklesIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAccount } from "@/features/account/api"
import { useOpenInRedesign } from "@/features/redesign/use-open-in-redesign"
import { uploadRoom, useAiAvailability } from "@/features/rooms/api"
import { useAiChoice } from "@/features/upload/use-ai-choice"
import { ApiError, apiUrl } from "@/lib/api"
import { GALLERY, PHOTO_STYLE } from "@/lib/constants"
import { t } from "@/lib/i18n"
import type { LightboxPhoto } from "./photo-lightbox"

/**
 * Restyles a library photo: the signed-in user's copy of it becomes a new room, just as if they had uploaded it on the
 * Redesign page, which then opens on it with the photo's room type, style and colors already picked. The app's busy
 * card shows meanwhile. Signed out, the button is shown but disabled, saying to sign in.
 * @param props.photo - The photo shown in the large view, with its room's type.
 */
export function RestyleButton({ photo }: { photo: LightboxPhoto }) {
  const openInRedesign = useOpenInRedesign()
  const signedIn = useAccount().data?.signedIn === true
  const availability = useAiAvailability().data
  const [ai] = useAiChoice(availability)
  const restyle = useMutation({
    meta: { blocking: true },
    // The photo is the mutation's variable: the large view can move to another one while the upload runs.
    mutationFn: async (picked: LightboxPhoto) => {
      const response = await fetch(apiUrl(picked.url))

      if (!response.ok) {
        throw new Error(response.statusText)
      }

      const picture = await response.blob()
      const file = new File([picture], GALLERY.restyleFileName, { type: picture.type })

      return uploadRoom(file, { ai: availability?.canChoose ? ai : undefined })
    },
    onSuccess: (room, picked) => {
      openInRedesign(room, {
        roomType: picked.roomType ?? undefined,
        style: picked.style && picked.style !== PHOTO_STYLE.AsBuilt ? picked.style : undefined,
        colors: picked.palette?.join(","),
      })
    },
    onError: (error) => {
      // The upload's answer says what went wrong; reading the library's photo has no message for the user.
      toast.error(error instanceof ApiError ? error.message : t("gallery.restyleFailed"))
    },
  })

  return (
    // A disabled button gets no hover, so the hint sits on what holds it.
    <span title={signedIn ? undefined : t("gallery.restyleSignIn")}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!signedIn || restyle.isPending}
        aria-description={signedIn ? undefined : t("gallery.restyleSignIn")}
        onClick={() => restyle.mutate(photo)}
        className={signedIn ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary dark:border-primary/40 dark:bg-primary/15 dark:hover:bg-primary/25" : undefined}
        data-gallery-restyle
      >
        {signedIn ? <WandSparklesIcon data-icon="inline-start" /> : <LockIcon data-icon="inline-start" />}
        {t("gallery.restyle")}
      </Button>
    </span>
  )
}

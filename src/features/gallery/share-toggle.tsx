import { useState } from "react"
import { GlobeIcon, LockIcon } from "lucide-react"
import { toast } from "sonner"

import { SwatchFan } from "@/components/swatch-fan"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { errorMessage } from "@/lib/api"
import { t } from "@/lib/i18n"

/** What the toggle says about a design and about a room: each in full, as the languages differ in gender. */
const SUBJECT_TEXTS = {
  design: { nowPublic: "gallery.nowPublicDesign", nowPrivate: "gallery.nowPrivateDesign", title: "gallery.makePublicDesign" },
  room: { nowPublic: "gallery.nowPublicRoom", nowPrivate: "gallery.nowPrivateRoom", title: "gallery.makePublicRoom" },
} as const

/**
 * The owner's switch for showing a design or a room's photos to everyone in the gallery. Making it public asks first,
 * and says what becomes visible; making it private again is one click.
 * @param props.isPublic - Whether it is public now.
 * @param props.subject - What it is, for the dialog: "design" or "room".
 * @param props.explains - What everyone will see.
 * @param props.pending - Whether a change is being saved.
 * @param props.onChange - Saves the new state; it resolves when done, or throws.
 * @param props.size - The button's size.
 * @param props.className - Extra classes for the button (to match the height of what sits beside it).
 */
export function ShareToggle({
  isPublic,
  subject,
  explains,
  pending,
  onChange,
  size = "default",
  className,
}: {
  isPublic: boolean
  subject: "design" | "room"
  explains: string
  pending: boolean
  onChange: (isPublic: boolean) => Promise<unknown>
  size?: "default" | "sm"
  className?: string
}) {
  const [asking, setAsking] = useState(false)
  const change = async (next: boolean) => {
    try {
      await onChange(next)
      setAsking(false)
      toast.success(t(next ? SUBJECT_TEXTS[subject].nowPublic : SUBJECT_TEXTS[subject].nowPrivate))
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size={size}
        className={className}
        disabled={pending}
        aria-pressed={isPublic}
        title={isPublic ? t("gallery.publicTip") : t("gallery.privateTip")}
        onClick={() => {
          if (isPublic) {
            void change(false)
          } else {
            setAsking(true)
          }
        }}
        data-share-toggle
      >
        {isPublic ? <GlobeIcon data-icon="inline-start" className="text-primary" /> : <LockIcon data-icon="inline-start" />}
        {isPublic ? t("gallery.public") : t("gallery.private")}
      </Button>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(SUBJECT_TEXTS[subject].title)}</DialogTitle>
            <DialogDescription>
              {explains} {t("gallery.makePublicText")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAsking(false)}>
              {t("gallery.cancel")}
            </Button>
            <Button once disabled={pending} onClick={() => void change(true)} data-share-confirm>
              {pending && <SwatchFan icon="inline-start" />}
              {t("gallery.makePublic")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

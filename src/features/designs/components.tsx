import { LayoutGridIcon } from "lucide-react"
import { useId, useState, type FormEvent, type ReactNode, type RefObject } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiUrl, errorMessage } from "@/lib/api"
import { useDeleteDesign, useEditDesign, type Design } from "./api"
import { DesignFields } from "./design-fields"
import { roomCount } from "./format"
import { latestPhotos } from "./rooms"
import { MESSAGES } from "@/lib/constants"
import { SwatchFan } from "@/components/swatch-fan"
import { t } from "@/lib/i18n"

/**
 * A design's rooms as one picture: the photo of a single room, or up to four in a grid, one photo (the newest) per room.
 * @param props.design - The design.
 */
export function DesignCover({ design }: { design: Design }) {
  const photos = latestPhotos(design).slice(0, 4)

  if (photos.length === 0) {
    return (
      <div className="grid aspect-[4/3] place-items-center bg-muted text-muted-foreground" data-design-empty>
        <LayoutGridIcon className="size-8" aria-hidden />
      </div>
    )
  }

  return (
    <div className={photos.length > 1 ? "grid aspect-[4/3] grid-cols-2 grid-rows-2 gap-0.5 bg-border" : "aspect-[4/3]"}>
      {photos.map((room, i) => (
        <img
          key={room.roomId}
          src={apiUrl(room.photoUrl)}
          alt=""
          loading="lazy"
          decoding="async"
          className={
            "h-full w-full bg-muted object-cover" +
            // Three photos: the first fills the left column.
            (photos.length === 3 && i === 0 ? " row-span-2" : "") +
            (photos.length === 2 ? " row-span-2" : "")
          }
        />
      ))}
    </div>
  )
}

/**
 * Edits a design's name and description.
 * @param props.design - The design.
 * @param props.open - Whether the dialog is shown.
 * @param props.onOpenChange - Shows or hides it.
 * @param props.returnFocusTo - Where the focus goes when it closes, if not to what opened it (a menu's button).
 */
export function DesignDetailsDialog({
  design,
  open,
  onOpenChange,
  returnFocusTo,
}: {
  design: Design
  open: boolean
  onOpenChange: (open: boolean) => void
  returnFocusTo?: RefObject<HTMLElement | null>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent returnFocusTo={returnFocusTo}>
        {/* The dialog drops its content once closed, so the fields start from the design on every open. */}
        <DesignDetailsForm design={design} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

/**
 * The fields and buttons of {@link DesignDetailsDialog}.
 * @param props.design - The design.
 * @param props.onDone - Closes the dialog (after saving, or on Cancel).
 */
function DesignDetailsForm({ design, onDone }: { design: Design; onDone: () => void }) {
  const edit = useEditDesign()
  const [name, setName] = useState(design.name)
  const [description, setDescription] = useState(design.description)
  const id = useId()

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    edit.mutate(
      { id: design.id, name: name.trim(), description: description.trim() },
      {
        onSuccess: () => {
          onDone()
          toast.success(MESSAGES.designUpdated)
        },
      },
    )
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{t("designs.editDesign")}</DialogTitle>
      </DialogHeader>
      <DesignFields
        id={id}
        name={name}
        description={description}
        onName={setName}
        onDescription={setDescription}
        rows={3}
        invalid={edit.isError}
        counted
      />
      {edit.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(edit.error)}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t("designs.cancel")}
        </Button>
        <Button type="submit" once disabled={name.trim().length === 0 || edit.isPending || edit.isSuccess}>
          {edit.isPending && <SwatchFan icon="inline-start" />}
          {t("designs.save")}
        </Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Confirms, then deletes the design with all its rooms.
 * @param props.design - The design.
 * @param props.open - Whether the dialog is shown.
 * @param props.onOpenChange - Shows or hides it.
 * @param props.onDeleted - Called once it is deleted (to leave its page, say).
 * @param props.returnFocusTo - Where the focus goes when it closes, if not to what opened it (a menu's button).
 */
export function DeleteDesignDialog({
  design,
  open,
  onOpenChange,
  onDeleted,
  returnFocusTo,
}: {
  design: Design
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: () => void
  returnFocusTo?: RefObject<HTMLElement | null>
}) {
  const remove = useDeleteDesign()

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      returnFocusTo={returnFocusTo}
      title={MESSAGES.deleteDesignTitle(design.name)}
      text={MESSAGES.deleteDesignText(roomCount(latestPhotos(design).length))}
      action={t("designs.deleteDesign")}
      pending={remove.isPending}
      onConfirm={() => {
        remove.mutate(design.id, {
          onSuccess: () => {
            onOpenChange(false)
            toast.success(MESSAGES.designDeleted)
            onDeleted?.()
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    />
  )
}

/**
 * A dialog that asks before a destructive action.
 * @param props.open - Whether it is shown.
 * @param props.onOpenChange - Shows or hides it.
 * @param props.title - The question.
 * @param props.text - What will happen.
 * @param props.action - The confirming button's label.
 * @param props.pending - Whether the action is running.
 * @param props.onConfirm - Runs the action.
 * @param props.returnFocusTo - Where the focus goes when it closes, if not to what opened it (a menu's button).
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  action,
  pending,
  onConfirm,
  returnFocusTo,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  text: ReactNode
  action: string
  pending: boolean
  onConfirm: () => void
  returnFocusTo?: RefObject<HTMLElement | null>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent returnFocusTo={returnFocusTo}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("designs.cancel")}
          </Button>
          <Button variant="destructive" once disabled={pending} onClick={onConfirm}>
            {pending && <SwatchFan icon="inline-start" />}
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

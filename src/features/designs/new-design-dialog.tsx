import { useId, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DesignFields } from "./design-fields"

/** What the dialog says by default: a design named while building a room is made with its first photo. */
const ROOM_TEXT = "The room you build goes into it. It is saved with the room's first photo."

/**
 * Asks for a new design's name and description: for a room about to be built (the design is then made with the room's
 * first photo), or for a new, empty design.
 * @param props.open - Whether it is shown.
 * @param props.onOpenChange - Shows or hides it.
 * @param props.initial - The name and description to start from (when changing one typed before).
 * @param props.onSave - Takes the name and description.
 */
export function NewDesignDialog({
  open,
  onOpenChange,
  initial,
  text = ROOM_TEXT,
  action = "Use this design",
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: { name: string; description: string }
  text?: string
  action?: string
  onSave: (design: { name: string; description: string }) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-new-design-dialog>
        {open && <NewDesignForm initial={initial} text={text} action={action} onSave={onSave} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

/**
 * The fields and buttons of {@link NewDesignDialog}.
 * @param props.initial - The name and description to start from.
 * @param props.onSave - Takes the name and description.
 * @param props.onCancel - Closes the dialog.
 */
function NewDesignForm({
  initial,
  text,
  action,
  onSave,
  onCancel,
}: {
  initial?: { name: string; description: string }
  text: string
  action: string
  onSave: (design: { name: string; description: string }) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? "")
  const [description, setDescription] = useState(initial?.description ?? "")
  const id = useId()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSave({ name: name.trim(), description: description.trim() })
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>New design</DialogTitle>
        <DialogDescription>{text}</DialogDescription>
      </DialogHeader>
      <DesignFields
        id={id}
        name={name}
        description={description}
        onName={setName}
        onDescription={setDescription}
        rows={3}
        placeholders={{ name: "Sea view flat", description: "Blues and sand for the whole flat" }}
        counted
      />
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={name.trim().length === 0} data-new-design-save>
          {action}
        </Button>
      </DialogFooter>
    </form>
  )
}

import { useState, type ReactNode } from "react"
import { CheckIcon, ImageIcon, PencilLineIcon, Trash2Icon, WandSparklesIcon, type LucideIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useChangeTake, useDescribeTake } from "@/features/rooms/api"
import type { PhotoTake, Room } from "@/features/rooms/types"
import { errorMessage } from "@/lib/api"
import { AI_MODE, BUILDER, MESSAGES } from "@/lib/constants"
import { isRepeatClick } from "@/lib/utils"
import { SwatchFan } from "@/components/swatch-fan"

/**
 * One of the photo page's options: a large button with an icon, a title and a short description, and what it opens
 * below it.
 * @param props.icon - Its icon.
 * @param props.title - What it does.
 * @param props.text - A short description.
 * @param props.open - Whether what it opens is shown (it then looks pressed).
 * @param props.busy - Whether its action is running: it shows a spinner and can't be pressed.
 * @param props.disabled - Whether it can't be pressed, without a spinner.
 * @param props.onClick - Runs it, or opens it.
 * @param props.children - What it opens, if anything.
 * @param props.name - Its name, for tests.
 * @param props.tone - "danger" for a destructive action: its icon and title in the destructive color.
 */
function OptionButton({
  icon: Icon,
  title,
  text,
  open = false,
  busy = false,
  disabled = false,
  onClick,
  children,
  name,
  tone,
}: {
  icon: LucideIcon
  title: string
  text: string
  open?: boolean
  busy?: boolean
  disabled?: boolean
  onClick: () => void
  children?: ReactNode
  name: string
  tone?: "danger"
}) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-soft", open && "border-primary")} data-photo-option={name}>
      <button
        type="button"
        aria-expanded={children === undefined ? undefined : open}
        aria-busy={busy}
        disabled={busy || disabled}
        onClick={(event) => !isRepeatClick(event) && onClick()}
        className="flex w-full items-start gap-3 rounded-2xl p-4 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      >
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground")}>
          {busy ? <SwatchFan className="size-5" /> : <Icon className="size-4" aria-hidden />}
        </span>
        <span className="min-w-0">
          <span className={cn("block font-medium", tone === "danger" && "text-destructive")}>{title}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
        </span>
      </button>
      {open && children && <div className="space-y-3 px-4 pb-4">{children}</div>}
    </section>
  )
}

/**
 * "Change with AI": the user describes a change to the photo shown, and the AI makes a new version of it, which is
 * added to the room's photos and shown.
 * @param props.room - The room.
 * @param props.take - The photo shown.
 * @param props.onChanged - Shows the new photo.
 */
export function ChangeOption({ room, take, onChanged }: { room: Room; take: PhotoTake; onChanged: (take: PhotoTake) => void }) {
  const change = useChangeTake(room.id)
  const [open, setOpen] = useState(false)
  const [words, setWords] = useState("")

  const submit = () => {
    change.mutate(
      { takeId: take.id, instructions: words.trim() },
      {
        onSuccess: (made) => {
          setWords("")
          setOpen(false)
          onChanged(made)
          toast.success(MESSAGES.photoChanged)
        },
        onError: (error) => toast.error(errorMessage(error)),
      }
    )
  }

  return (
    <OptionButton
      icon={WandSparklesIcon}
      title="Change with AI"
      text="Describe what to change; the AI makes a new version of this photo."
      open={open}
      busy={change.isPending}
      onClick={() => setOpen(!open)}
      name="change"
    >
      <div className="space-y-1.5">
        <Label htmlFor="photo-change">What should change?</Label>
        <Textarea
          id="photo-change"
          rows={3}
          value={words}
          maxLength={BUILDER.instructionsLength}
          placeholder="Such as: make the sofa green velvet, warm evening light"
          onChange={(event) => setWords(event.target.value)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {room.aiMode === AI_MODE.Real
          ? "Uses the real AI (FLUX 3 Image Klein on fal.ai): about 1 cent and a few seconds."
          : "Uses the fake AI: the new version looks the same as this one."}
      </p>
      <Button className="w-full" once disabled={words.trim().length === 0 || change.isPending} onClick={submit} data-make-change>
        {change.isPending && <SwatchFan icon="inline-start" />}
        {change.isPending ? "Making the change…" : "Make the change"}
      </Button>
    </OptionButton>
  )
}

/**
 * "Use as the room's photo": the photo shown becomes the room's photo, the one its design and lists show. For the room's
 * photo it says so instead.
 * @param props.room - The room.
 * @param props.take - The photo shown.
 * @param props.busy - Whether it is being made the room's photo.
 * @param props.onChoose - Makes it the room's photo.
 */
export function ChooseOption({ room, take, busy, onChoose }: { room: Room; take: PhotoTake; busy: boolean; onChoose: () => void }) {
  const chosen = take.id === room.chosenTakeId

  return (
    <OptionButton
      icon={chosen ? CheckIcon : ImageIcon}
      title={chosen ? "This is the room's photo" : "Use as the room's photo"}
      text={chosen ? "Its design and lists show this photo." : "Show this photo for the room in its design and lists."}
      busy={busy}
      disabled={chosen}
      onClick={onChoose}
      name="choose"
    />
  )
}

/**
 * "Describe this photo": a text box with the photo's description, saved with a button. The description shows under the
 * photo in the gallery. The box starts over with each photo shown.
 * @param props.room - The room.
 * @param props.take - The photo shown.
 */
export function DescribeOption({ room, take }: { room: Room; take: PhotoTake }) {
  const describe = useDescribeTake(room.id)
  const [open, setOpen] = useState(false)

  return (
    <OptionButton
      icon={PencilLineIcon}
      title="Describe this photo"
      text={take.note ? "Change what people read under this photo." : "Add a few words people read under this photo."}
      open={open}
      busy={describe.isPending}
      onClick={() => setOpen(!open)}
      name="describe"
    >
      <DescribeForm key={take.id} take={take} pending={describe.isPending} onSave={(note) => describe.mutate({ takeId: take.id, note }, { onSuccess: () => toast.success(MESSAGES.photoDescribed), onError: (error) => toast.error(errorMessage(error)) })} />
    </OptionButton>
  )
}

/**
 * The description box and its Save button; the text restarts from the photo's description for each photo.
 * @param props.take - The photo.
 * @param props.pending - Whether a save is running.
 * @param props.onSave - Saves the text.
 */
function DescribeForm({ take, pending, onSave }: { take: PhotoTake; pending: boolean; onSave: (note: string) => void }) {
  const [words, setWords] = useState(take.note)

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="photo-describe">Description</Label>
        <Textarea
          id="photo-describe"
          rows={3}
          value={words}
          maxLength={BUILDER.noteLength}
          placeholder="Such as: morning light, green velvet sofa"
          onChange={(event) => setWords(event.target.value)}
        />
      </div>
      <Button className="w-full" once disabled={words.trim() === take.note || pending} onClick={() => onSave(words.trim())} data-save-description>
        Save description
      </Button>
    </>
  )
}

/**
 * "Delete this photo": asks first (the page shows the question), then deletes the photo shown. A room's only photo
 * can't be deleted.
 * @param props.only - Whether it is the room's only photo.
 * @param props.busy - Whether it is being deleted.
 * @param props.onDelete - Asks whether to delete it.
 */
export function DeleteOption({ only, busy, onDelete }: { only: boolean; busy: boolean; onDelete: () => void }) {
  return (
    <OptionButton
      icon={Trash2Icon}
      title="Delete this photo"
      text={only ? "The room's only photo stays. Remove the room from its design instead." : "Remove it from the room's photos."}
      busy={busy}
      disabled={only}
      onClick={onDelete}
      name="delete"
      tone="danger"
    />
  )
}

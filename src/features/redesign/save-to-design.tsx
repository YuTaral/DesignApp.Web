import { useState } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowRightIcon, BookmarkIcon, CheckIcon } from "lucide-react"
import { toast } from "sonner"

import { SwatchFan } from "@/components/swatch-fan"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { useAccount } from "@/features/account/api"
import { useAddDesignRoom, useCreateDesign, useDesigns } from "@/features/designs/api"
import { chooseRoomTake } from "@/features/rooms/api"
import { errorMessage } from "@/lib/api"
import { LIMITS, QUERY_KEYS, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * Keeps a redesign for good: the shown version becomes the room's photo, and the room goes into one of the user's
 * designs or a new one. A guest is asked to sign in first. Once the shown version is the saved one, the button says so
 * and opening the design takes its place; another version can be saved over it.
 * @param props.roomId - The room.
 * @param props.takeId - The version shown.
 * @param props.chosen - Whether the version shown is the room's photo.
 * @param props.name - The name a new design gets when the user types none.
 */
export function SaveToDesign({ roomId, takeId, chosen, name }: { roomId: string; takeId: string; chosen: boolean; name: string }) {
  const queryClient = useQueryClient()
  const signedIn = useAccount().data?.signedIn === true
  const here = useRouterState({ select: (state) => state.location.href })
  const designs = useDesigns(signedIn)
  const create = useCreateDesign()
  const add = useAddDesignRoom()
  const [target, setTarget] = useState("")
  const [newName, setNewName] = useState("")
  const [saving, setSaving] = useState(false)
  // A design made here whose room couldn't be added yet: trying again uses it instead of making another.
  const [made, setMade] = useState<string | null>(null)
  const [savedIn, setSavedIn] = useState<string | null>(null)
  const holding = designs.data?.find((design) => design.rooms.some((room) => room.roomId === roomId))?.id ?? savedIn
  const saved = holding !== null && chosen

  async function save() {
    setSaving(true)

    try {
      const room = await chooseRoomTake(roomId, takeId)

      queryClient.setQueryData(QUERY_KEYS.room(roomId), room)

      if (!holding) {
        let designId = target || made

        if (!designId) {
          designId = (await create.mutateAsync({ name: newName.trim() || name, description: "" })).id
          setMade(designId)
        }

        await add.mutateAsync({ designId, roomId })
        setSavedIn(designId)
      }

      toast.success(t("redesign.saved"))
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (!signedIn) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link to={ROUTES.signIn} search={{ redirect: here }} className="font-medium text-primary underline-offset-4 hover:underline">
          {t("redesign.signInToSave")}
        </Link>
      </p>
    )
  }

  return (
    <div className="space-y-2" data-redesign-save>
      {!holding && (
        <NativeSelect aria-label={t("redesign.saveTo")} value={target} onChange={(event) => setTarget(event.target.value)}>
          <option value="">{t("redesign.newDesign")}</option>
          {designs.data?.map((design) => <option key={design.id} value={design.id}>{design.name}</option>)}
        </NativeSelect>
      )}
      {!holding && !target && !made && (
        <Input aria-label={t("redesign.designName")} placeholder={name} value={newName} maxLength={LIMITS.design.name} disabled={saving}
          onChange={(event) => setNewName(event.target.value)} data-redesign-design-name />
      )}
      {saved ? (
        <p className="flex items-center justify-center gap-1.5 py-1 text-sm font-medium" role="status" data-redesign-saved>
          <CheckIcon className="size-4 text-primary" aria-hidden />
          {t("redesign.savedState")}
        </p>
      ) : (
        <Button size="lg" className="w-full" disabled={saving || designs.isLoading} onClick={() => void save()} data-redesign-save-button>
          {saving ? <SwatchFan icon="inline-start" /> : <BookmarkIcon data-icon="inline-start" />}
          {t(holding ? "redesign.saveVersion" : "redesign.save")}
        </Button>
      )}
      {holding ? (
        <Button size="lg" variant={saved ? "default" : "outline"} className="w-full" asChild>
          <Link to={ROUTES.design} params={{ designId: holding }} data-redesign-open-design>
            {t("redesign.openDesign")}
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{t("redesign.unsaved")}</p>
      )}
    </div>
  )
}

import { useState } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { BookmarkIcon, CheckIcon } from "lucide-react"
import { toast } from "sonner"

import { SwatchFan } from "@/components/swatch-fan"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { useAccount } from "@/features/account/api"
import { useAddDesignRoom, useCreateDesign, useDesigns } from "@/features/designs/api"
import { chooseRoomTake } from "@/features/rooms/api"
import { errorMessage } from "@/lib/api"
import { ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * Keeps a redesign for good: the shown version becomes the room's photo, and the room goes into one of the user's
 * designs or a new one. A guest is asked to sign in first.
 * @param props.roomId - The room.
 * @param props.takeId - The version shown.
 * @param props.name - The name of a new design.
 */
export function SaveToDesign({ roomId, takeId, name }: { roomId: string; takeId: string; name: string }) {
  const signedIn = useAccount().data?.signedIn === true
  const here = useRouterState({ select: (state) => state.location.href })
  const designs = useDesigns(signedIn)
  const create = useCreateDesign()
  const add = useAddDesignRoom()
  const [target, setTarget] = useState("")
  const [saving, setSaving] = useState(false)
  // A design made here whose room couldn't be added yet: trying again uses it instead of making another.
  const [made, setMade] = useState<string | null>(null)
  const [savedIn, setSavedIn] = useState<string | null>(null)
  const holding = designs.data?.find((design) => design.rooms.some((room) => room.roomId === roomId))?.id ?? savedIn

  async function save() {
    setSaving(true)

    try {
      await chooseRoomTake(roomId, takeId)

      if (!holding) {
        let designId = target || made

        if (!designId) {
          designId = (await create.mutateAsync({ name, description: "" })).id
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
      <Button size="lg" className="w-full" disabled={saving || designs.isLoading} onClick={() => void save()} data-redesign-save-button>
        {saving ? <SwatchFan icon="inline-start" /> : <BookmarkIcon data-icon="inline-start" />}
        {t("redesign.save")}
      </Button>
      {holding ? (
        <Button size="lg" variant="outline" className="w-full" asChild>
          <Link to={ROUTES.design} params={{ designId: holding }} data-redesign-open-design>
            <CheckIcon data-icon="inline-start" />
            {t("redesign.openDesign")}
          </Link>
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{t("redesign.unsaved")}</p>
      )}
    </div>
  )
}

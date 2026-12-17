import { Link } from "@tanstack/react-router"
import { WandSparklesIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Room } from "@/features/rooms/types"
import { apiUrl } from "@/lib/api"
import { ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * What a room with only its own photo (an upload) shows: the photo, and the way to redesign it.
 * @param props.room - The room.
 */
export function PhotoOnly({ room }: { room: Room }) {
  return (
  <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-4 py-10 text-center sm:px-6" data-photo-only>
    <img src={apiUrl(room.photoUrl)} alt="" className="max-h-[60dvh] w-full rounded-2xl border bg-muted object-contain shadow-soft" />
    <div className="space-y-1.5">
      <h1 className="text-3xl font-semibold tracking-tight">{t("photos.redesignThisRoom")}</h1>
      <p className="text-pretty text-muted-foreground">
        {t("photos.redesignThisRoomText")}
      </p>
    </div>
    <Button size="lg" asChild>
      <Link to={ROUTES.redesign} search={{ room: room.id }} data-photo-redesign>
        <WandSparklesIcon data-icon="inline-start" />
        {t("nav.redesign")}
      </Link>
    </Button>
  </div>
  )
}

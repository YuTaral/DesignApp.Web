import { ArrowRightIcon } from "lucide-react"

import { ShowcasePicture } from "@/features/home/showcase-picture"
import { ROOM_TYPE_NAMES, type RoomType } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * One room in three stages, left to right: its plan, the 3D room and the AI photo. The room is the one chosen in the hero.
 * @param props.room - The room shown.
 */
export function PlanToPhoto({ room }: { room: RoomType }) {
  const name = ROOM_TYPE_NAMES[room]
  const stages = [
    { key: "plan", title: t("home.stagePlan"), text: t("home.stagePlanText"), picture: <img src={`/home/plan-${room}.jpg`} alt={t("home.pictureAlt", { room: name, view: t("home.stagePlan") })} loading="lazy" decoding="async" className="size-full object-contain p-2" /> },
    { key: "3d", title: t("home.view3d"), text: t("home.stage3dText"), picture: <ShowcasePicture name={`${room}-3d`} alt={t("home.pictureAlt", { room: name, view: t("home.view3d") })} /> },
    { key: "photo", title: t("home.aiPhoto"), text: t("home.stagePhotoText"), picture: <ShowcasePicture name={`${room}-photo`} alt={t("home.pictureAlt", { room: name, view: t("home.aiPhoto") })} /> },
  ]

  return (
    <section aria-labelledby="stages-heading" className="space-y-6" data-plan-to-photo>
      <div className="mx-auto max-w-2xl space-y-2 text-center">
        <h2 id="stages-heading" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {t("home.stagesTitle", { room: name.toLowerCase() })}
        </h2>
        <p className="text-pretty text-muted-foreground">{t("home.stagesText")}</p>
      </div>
      <ol className="grid items-start gap-4 sm:grid-cols-3">
        {stages.map(({ key, title, text, picture }, index) => (
          <li key={key} className="relative space-y-3" data-stage={key}>
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border bg-[#f4f2ec] shadow-soft">{picture}</div>
            <div className="px-1">
              <p className="font-semibold">
                {index + 1}. {title}
              </p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
            {index < stages.length - 1 && (
              <ArrowRightIcon className="absolute top-[38%] -right-[1.1rem] z-10 hidden size-6 rounded-full border bg-card p-1 text-primary shadow-soft sm:block" aria-hidden />
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

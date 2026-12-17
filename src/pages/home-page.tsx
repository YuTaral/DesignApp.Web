import { lazy, Suspense, useState } from "react"
import { Link, useSearch } from "@tanstack/react-router"
import { ArrowRightIcon, LayoutGridIcon, RulerIcon, SofaIcon, SparklesIcon } from "lucide-react"
import { motion } from "motion/react"

import { Reveal } from "@/components/reveal"
import { Button } from "@/components/ui/button"
import { GallerySection } from "@/features/home/gallery-section"
import { RoomShowcase } from "@/features/home/room-showcase"
import { Marquee } from "@/features/home/marquee"
import { RedesignSection } from "@/features/home/redesign-section"
import { PhotoStart } from "@/features/builder/photo/photo-start"
import { TargetBanner } from "@/features/designs/target-banner"
import { useTargetDesign } from "@/features/designs/use-target-design"
import { SampleStrip } from "@/features/library/sample-strip"
import { useAiAvailability } from "@/features/rooms/api"
import { useAiChoice } from "@/features/upload/use-ai-choice"
import { ROOM_TYPE, ROUTES, type RoomType } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** The blog section, loaded after the page: the posts' text is not needed for the first view. */
const BlogSection = lazy(() => import("@/features/home/blog-section"))

/** The room builder's steps, under the hero. */
const steps = [
  {
    icon: RulerIcon,
    title: "home.step1Title",
    text: "home.step1Text",
  },
  {
    icon: SofaIcon,
    title: "home.step2Title",
    text: "home.step2Text",
  },
  {
    icon: SparklesIcon,
    title: "home.step3Title",
    text: "home.step3Text",
  },
] as const

/**
 * Landing page: building a room comes first (the app's main thing), with a photo of a finished room; then starting
 * from a photo of a real room, which the AI reads into a 3D plan that opens in the builder. With `?design=` (Add room
 * on a design's page) the plan's photos go into that design, and the photo comes first.
 */
export function HomePage() {
  const { design: designId } = useSearch({ from: "/" })
  const { target } = useTargetDesign(designId)
  const availability = useAiAvailability().data
  const [ai] = useAiChoice(availability)

  const [room, setRoom] = useState<RoomType>(ROOM_TYPE.LivingRoom)

  const uploadSection = (
    <section aria-labelledby="upload-heading" className="mx-auto max-w-2xl space-y-5" data-upload-section>
      <div className="text-center">
        <h2 id="upload-heading" className="text-2xl font-semibold tracking-tight text-balance">
          {target ? t("home.addFromPhoto") : t("home.orStartFromPhoto")}
        </h2>
        <p className="mt-2 text-pretty text-muted-foreground">
          {t("home.uploadAPhotoThe")}
        </p>
      </div>
      {target && <TargetBanner design={target} what="photo" />}
      <PhotoStart ai={availability?.canChoose ? ai : undefined} choice={target ? { designId: target.id } : {}} />
      <SampleStrip designId={target?.id} />
    </section>
  )

  return (
    <div className="mx-auto w-full max-w-6xl space-y-16 px-4 py-10 sm:px-6 sm:py-14">
      {target && uploadSection}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="grid items-center gap-8 rounded-3xl border bg-gradient-to-br from-accent/70 via-card to-teal-soft/50 p-3 shadow-soft sm:p-6 lg:grid-cols-[2fr_3fr] lg:gap-8"
        aria-labelledby="build-heading"
        data-build-hero
      >
        <div className="pt-3 text-center lg:pt-0 lg:pl-3 lg:text-left">
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-primary shadow-soft">
            <SparklesIcon className="size-3.5" aria-hidden />
            {t("home.aiRoomBuilder")}
          </p>
          <h1 id="build-heading" className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {t("home.heroLead")} <span className="text-primary italic">{t("home.realPhoto")}</span>
          </h1>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            {t("home.drawTheWallsPlace")}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Button size="lg" asChild>
              <Link to={ROUTES.build} search={{ roomType: room, design: designId }} data-start-building>
                <RulerIcon data-icon="inline-start" />
                {t("home.openBuilder")}
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to={ROUTES.samples} search={{}}>
                <LayoutGridIcon data-icon="inline-start" />
                {t("home.tryASampleHouse")}
              </Link>
            </Button>
          </div>
        </div>
        <RoomShowcase room={room} onChoose={setRoom} />
      </motion.section>

      <Marquee />

      <Reveal>
        <RedesignSection />
      </Reveal>

      <section aria-label={t("home.howTheRoomBuilder")} className="grid gap-4 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.12 + index * 0.06, ease: "easeOut" }}
            className="rounded-2xl border bg-card p-6 shadow-soft"
          >
            <div className={"mb-4 flex size-11 items-center justify-center rounded-xl " + (index === 1 ? "bg-teal-soft text-teal-soft-foreground" : "bg-accent text-accent-foreground")}>
              <Icon className="size-5" />
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              {index + 1}. {t(title)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t(text)}</p>
          </motion.div>
        ))}
      </section>

      <Reveal>
        <GallerySection />
      </Reveal>

      <Suspense fallback={null}>
        <Reveal>
          <BlogSection />
        </Reveal>
      </Suspense>

      {!target && <Reveal>{uploadSection}</Reveal>}

      {!target && (
        <section
          aria-labelledby="closing-heading"
          className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-accent via-accent to-teal-soft px-6 py-12 text-center shadow-soft sm:px-12"
          data-closing-call
        >
          <h2 id="closing-heading" className="text-3xl font-semibold tracking-tight text-balance text-accent-foreground sm:text-4xl">
            {t("home.yourNextRoomStarts")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-accent-foreground/80">
            {t("home.drawItInMinutes")}
          </p>
          <Button size="lg" className="mt-7" asChild>
            <Link to={ROUTES.build} search={{ roomType: room }}>
              <RulerIcon data-icon="inline-start" />
              {t("home.openBuilder")}
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </section>
      )}
    </div>
  )
}

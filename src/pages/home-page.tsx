import { Link, useSearch } from "@tanstack/react-router"
import { ArrowRightIcon, LayoutGridIcon, RulerIcon, SofaIcon, SparklesIcon } from "lucide-react"
import { motion } from "motion/react"

import heroPhoto from "@/assets/home-room.jpg"
import heroAvif from "@/assets/home-room-1600.avif"
import heroAvifSmall from "@/assets/home-room-960.avif"
import heroWebp from "@/assets/home-room-1600.webp"
import heroWebpSmall from "@/assets/home-room-960.webp"
import { Button } from "@/components/ui/button"
import { PhotoStart } from "@/features/builder/photo-start"
import { TargetBanner } from "@/features/designs/target-banner"
import { useTargetDesign } from "@/features/designs/use-target-design"
import { SampleStrip } from "@/features/library/sample-strip"
import { useAiAvailability } from "@/features/rooms/api"
import { useAiChoice } from "@/features/upload/use-ai-choice"
import { ROUTES } from "@/lib/constants"

/** How wide the hero photo is shown: its column on a wide screen, the page's width below that. */
const HERO_SIZES = "(min-width: 1024px) 570px, 100vw"

/** The room builder's steps, under the hero. */
const steps = [
  {
    icon: RulerIcon,
    title: "Draw your room",
    text: "Pick the room type and its size, or shape the walls into an L or an alcove.",
  },
  {
    icon: SofaIcon,
    title: "Furnish it",
    text: "Drag in sofas, tables, windows and doors, and give each its size and color.",
  },
  {
    icon: SparklesIcon,
    title: "Get real photos",
    text: "The AI turns any view of it into a realistic photo, then you change or restyle it.",
  },
]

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

  const uploadSection = (
    <section aria-labelledby="upload-heading" className="mx-auto max-w-2xl space-y-5" data-upload-section>
      <div className="text-center">
        <h2 id="upload-heading" className="text-2xl font-semibold tracking-tight text-balance">
          {target ? "Add a room from a photo" : "Or start from a photo of your room"}
        </h2>
        <p className="mt-2 text-pretty text-muted-foreground">
          Upload a photo: the AI reads it into a 3D plan you can rearrange, refurnish and restyle, then photograph again.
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
        className="grid items-center gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12"
        aria-labelledby="build-heading"
        data-build-hero
      >
        <div className="text-center lg:text-left">
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-primary shadow-soft">
            <SparklesIcon className="size-3.5" aria-hidden />
            AI room builder
          </p>
          <h1 id="build-heading" className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Build your room, then see it as a <span className="text-primary italic">real photo</span>
          </h1>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            Draw the walls, place the furniture, and the AI turns it into a realistic photo you can change and restyle.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Button size="lg" asChild>
              <Link to={ROUTES.build} data-start-building>
                <RulerIcon data-icon="inline-start" />
                Build a room
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to={ROUTES.library} search={{}}>
                <LayoutGridIcon data-icon="inline-start" />
                Try a sample house
              </Link>
            </Button>
          </div>
        </div>
        <div className="relative">
          {/* A soft glow in the accent color behind the photo. */}
          <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-primary/15 blur-3xl" aria-hidden />
          {/* AVIF, else WebP (each in two widths for the screen), else the JPEG; it's the first thing seen, so it loads first. */}
          <picture>
            <source type="image/avif" srcSet={`${heroAvifSmall} 960w, ${heroAvif} 1600w`} sizes={HERO_SIZES} />
            <source type="image/webp" srcSet={`${heroWebpSmall} 960w, ${heroWebp} 1600w`} sizes={HERO_SIZES} />
            <img
              src={heroPhoto}
              alt="A bright living room: a linen sofa, a wooden armchair, a round oak coffee table and tall windows with sheer curtains"
              width={1600}
              height={1195}
              fetchPriority="high"
              decoding="async"
              className="aspect-[4/3] w-full rounded-3xl border object-cover shadow-float"
            />
          </picture>
        </div>
      </motion.section>

      <section aria-label="How the room builder works" className="grid gap-4 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.12 + index * 0.06, ease: "easeOut" }}
            className="rounded-2xl border bg-card p-6 shadow-soft"
          >
            <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Icon className="size-5" />
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              {index + 1}. {title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </motion.div>
        ))}
      </section>

      {!target && uploadSection}

      {!target && (
        <section
          aria-labelledby="closing-heading"
          className="relative overflow-hidden rounded-3xl border bg-accent px-6 py-12 text-center shadow-soft sm:px-12"
          data-closing-call
        >
          <h2 id="closing-heading" className="text-3xl font-semibold tracking-tight text-balance text-accent-foreground sm:text-4xl">
            Your next room starts with a plan
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-accent-foreground/80">
            Draw it in minutes, furnish it from the catalog, and see it as a photo before you buy a thing.
          </p>
          <Button size="lg" className="mt-7" asChild>
            <Link to={ROUTES.build}>
              <RulerIcon data-icon="inline-start" />
              Build a room
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </section>
      )}
    </div>
  )
}

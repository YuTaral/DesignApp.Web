import { Link } from "@tanstack/react-router"
import { ArrowRightIcon, WandSparklesIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DiagonalReveal } from "@/features/home/diagonal-reveal"
import { ShowcasePicture } from "@/features/home/showcase-picture"
import { ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** The home page's Redesign section, laid out like the builder's hero: the words beside a photo turning into its redesign. */
export function RedesignSection() {
  return (
    <section aria-labelledby="redesign-heading"
      className="grid items-center gap-8 rounded-3xl border bg-gradient-to-br from-accent/70 via-card to-teal-soft/50 p-3 shadow-soft sm:p-6 lg:grid-cols-[2fr_3fr]">
      <div className="pt-3 text-center lg:pt-0 lg:pl-3 lg:text-left">
        <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-primary shadow-soft">
          <WandSparklesIcon className="size-3.5" aria-hidden />
          {t("redesign.eyebrow")}
        </p>
        <h2 id="redesign-heading" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {t("redesign.homeTitle")}
        </h2>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">{t("redesign.homeText")}</p>
        <Button size="lg" className="mt-7" asChild>
          <Link to={ROUTES.redesign} search={{}} data-home-redesign>
            <WandSparklesIcon data-icon="inline-start" />
            {t("redesign.homeAction")}
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </Button>
      </div>
      <DiagonalReveal
        className="aspect-[4/3] min-w-0 rounded-2xl border bg-muted shadow-float"
        beforeLabel={t("redesign.before")}
        afterLabel={t("redesign.after")}
        before={<ShowcasePicture name="Redesign-before" alt={t("redesign.before")} />}
        after={<ShowcasePicture name="Redesign-after" alt={t("redesign.after")} />}
      />
    </section>
  )
}

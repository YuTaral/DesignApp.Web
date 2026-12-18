import { Page, PageTitle } from "@/components/page"
import type { LegalTexts } from "@/features/legal/types"
import { HowToPlayer } from "@/features/info/how-to-player"
import { LEGAL } from "@/lib/constants"
import { getLanguage, t } from "@/lib/i18n"

/**
 * A legal page (Terms of Use, Privacy Policy): its title, when it last changed, an opening paragraph, then its sections,
 * with the contact address at the end.
 * @param props.texts - The page in each language.
 * @param props.name - The page's name for tests and links (`terms`, `privacy`, `faq` or `about`).
 * @param props.dated - Whether to show when the text last changed (the legal pages do).
 */
export function LegalPage({ texts, name, dated = true }: { texts: LegalTexts; name: string; dated?: boolean }) {
  const language = getLanguage()
  const doc = texts[language]
  const updated = new Intl.DateTimeFormat(language, { dateStyle: "long" }).format(new Date(LEGAL.updated))

  return (
    <Page className="max-w-3xl" data-legal={name}>
      <PageTitle title={doc.title} description={doc.intro} eyebrow={dated ? t("legal.updated", { date: updated }) : undefined} />
      <div className="mt-10 space-y-8">
        {doc.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight">{section.heading}</h2>
            {section.paragraphs?.map((text) => (
              <p key={text} className="text-pretty text-muted-foreground">
                {text}
              </p>
            ))}
            {section.story && section.items && <HowToPlayer story={section.story} captions={section.items} />}
            {!section.story && section.items && (
              <ul className="list-disc space-y-1.5 pl-5 text-pretty text-muted-foreground marker:text-primary/60">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <p className="border-t pt-6 text-sm text-muted-foreground">
          {t("legal.contact")}{" "}
          <a href={`mailto:${LEGAL.contactEmail}`} className="font-medium text-foreground underline-offset-4 hover:underline">
            {LEGAL.contactEmail}
          </a>
        </p>
      </div>
    </Page>
  )
}

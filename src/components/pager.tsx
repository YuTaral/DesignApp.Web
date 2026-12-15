import type { ComponentProps, ReactNode } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { t } from "@/lib/i18n"

/**
 * The buttons to the previous and next page of a list, around "Page 2 of 5". An unavailable one is a disabled button;
 * the others are links the caller makes, so the address keeps the page (and whatever else it holds).
 * @param props.page - The page shown, from 1.
 * @param props.pages - How many there are.
 * @param props.label - What the pages are of, for screen readers ("Pages of designs").
 * @param props.link - Wraps a button's content in the link to a page; it is given the page, from 1, and the content.
 * Other props go to the `nav`.
 */
export function Pager({
  page,
  pages,
  label,
  link,
  ...props
}: { page: number; pages: number; label: string; link: (to: number, content: ReactNode) => ReactNode } & Omit<ComponentProps<"nav">, "children">) {
  const previous = (
    <>
      <ChevronLeftIcon data-icon="inline-start" />
      {t("pager.previous")}
    </>
  )
  const next = (
    <>
      {t("pager.next")}
      <ChevronRightIcon data-icon="inline-end" />
    </>
  )

  return (
    <nav aria-label={label} className="mt-8 flex items-center justify-center gap-3" {...props}>
      <PageButton to={page - 1} disabled={page === 1} link={link}>
        {previous}
      </PageButton>
      <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        {t("pager.page", { page, pages })}
      </p>
      <PageButton to={page + 1} disabled={page === pages} link={link}>
        {next}
      </PageButton>
    </nav>
  )
}

/**
 * One of the pager's buttons.
 * @param props.to - The page it opens.
 * @param props.disabled - Whether there is no such page.
 * @param props.link - Makes the link to a page.
 * @param props.children - The label.
 */
function PageButton({ to, disabled, link, children }: { to: number; disabled: boolean; link: (to: number, content: ReactNode) => ReactNode; children: ReactNode }) {
  if (disabled) {
    return (
      <Button variant="outline" disabled>
        {children}
      </Button>
    )
  }

  return (
    <Button variant="outline" asChild>
      {link(to, children)}
    </Button>
  )
}

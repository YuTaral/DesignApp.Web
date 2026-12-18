import { Children, type ReactNode } from "react"
import { ChevronRightIcon } from "lucide-react"
import { cn } from "cn"
import { t } from "@/lib/i18n"

/**
 * Where the page is: its parents as links, such as My designs, a design and a floor, with arrows between them.
 * @param props.children - The links, outermost first.
 * @param props.trailing - Also writes an arrow after the last one, for the page's name beside the trail.
 * @param props.prominent - Draws the links in the text color, underlined, so the way back stands out (the builder's).
 * @param props.className - Placement.
 */
export function Breadcrumbs({ children, trailing = false, prominent = false, className }: { children: ReactNode; trailing?: boolean; prominent?: boolean; className?: string }) {
  const crumbs = Children.toArray(children)
  const arrow = <ChevronRightIcon className="size-3.5 shrink-0 opacity-60" aria-hidden />

  return (
    <nav aria-label={t("nav.breadcrumb")} className={cn("min-w-0", className)} data-breadcrumbs>
      <ol className={cn("flex min-w-0 flex-wrap items-center gap-1 text-sm text-muted-foreground", prominent && "font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-4 [&_a:hover]:decoration-foreground")}>
        {crumbs.map((crumb, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1 [&>a]:max-w-40 [&>a]:truncate [&>a]:rounded-md [&>a]:px-1 [&>a]:py-1 [&>a]:outline-none [&>a]:transition-colors [&>a]:hover:text-foreground [&>a]:focus-visible:ring-3 [&>a]:focus-visible:ring-ring/50">
            {i > 0 && arrow}
            {crumb}
          </li>
        ))}
        {trailing && <li aria-hidden>{arrow}</li>}
      </ol>
    </nav>
  )
}

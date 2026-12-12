import { cn } from "cn"
import type { ComponentProps, ReactNode } from "react"

/**
 * The layout every second page of the builder shares: a serif title and a short description, the content, and a footer of
 * actions pinned to the bottom of the page.
 * @param props.title - The page title.
 * @param props.description - One or two lines under the title.
 * @param props.actions - The buttons of the footer (Cancel and the confirming one).
 * @param props.children - The content.
 */
export function ScreenLayout({ title, description, actions, children, className, ...rest }: { title: string; description: string; actions: ReactNode; children: ReactNode } & ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl space-y-5 px-4 pt-4 sm:px-6 sm:pt-6", className)} {...rest}>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-pretty text-muted-foreground">{description}</p>
      </div>
      {children}
      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">{actions}</div>
    </div>
  )
}

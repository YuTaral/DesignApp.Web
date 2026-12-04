import type { ComponentProps } from "react"
import { cn } from "cn"

/**
 * The content area of a page: centered at the header's width, with the same side and top padding on every page.
 * Takes the props of a `div`; `className` adds to (or overrides) the layout, such as a grid or a narrower width.
 */
export function Page({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14", className)} {...props} />
}

/**
 * A page's title, in the display serif at one size on every page, with an optional line above it (a step or a
 * category) and a description under it.
 * @param props.eyebrow - A short line above the title, such as "Step 1 of 3".
 * @param props.title - The title.
 * @param props.description - The text under the title.
 * @param props.titleRef - A ref to the heading, for moving the focus to it.
 * @param props.className - Classes for the wrapper.
 */
export function PageTitle({
  eyebrow,
  title,
  description,
  titleRef,
  className,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  titleRef?: React.Ref<HTMLHeadingElement>
  className?: string
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {eyebrow && <p className="mb-2 text-sm font-medium text-primary">{eyebrow}</p>}
      <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className="text-3xl font-semibold tracking-tight text-balance outline-none sm:text-4xl">
        {title}
      </h1>
      {description && <p className="mt-3 text-pretty text-muted-foreground">{description}</p>}
    </div>
  )
}

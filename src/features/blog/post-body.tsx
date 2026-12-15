import { Link } from "@tanstack/react-router"
import { LightbulbIcon } from "lucide-react"

import { inlineParts } from "./blocks"
import type { Block } from "./types"

/**
 * A line of a post: its words, with links as links (a page of the app opens in the app, another site in the browser).
 * @param props.text - The line, which may hold `[words](address)`.
 */
function Inline({ text }: { text: string }) {
  return inlineParts(text).map((part, i) => {
    if (!part.href) {
      return part.text
    }

    const linkClass = "font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary"

    return part.href.startsWith("/") ? (
      // The address is written in the post, so the router can't check it as a route.
      <Link key={i} to={part.href as "/"} search={{}} className={linkClass}>
        {part.text}
      </Link>
    ) : (
      <a key={i} href={part.href} rel="noopener" className={linkClass}>
        {part.text}
      </a>
    )
  })
}

/**
 * A post's text: headings, paragraphs, lists and tips, in the reading style of the blog.
 * @param props.body - The post's blocks.
 */
export function PostBody({ body }: { body: Block[] }) {
  return (
    <div className="space-y-5 text-base leading-relaxed text-pretty text-foreground/90" data-post-body>
      {body.map((block, i) => {
        switch (block.type) {
          case "h2":
            return (
              <h2 key={i} className="pt-4 text-2xl font-semibold tracking-tight text-foreground">
                <Inline text={block.text} />
              </h2>
            )
          case "p":
            return (
              <p key={i}>
                <Inline text={block.text} />
              </p>
            )
          case "tip":
            return (
              <aside key={i} className="flex gap-3 rounded-2xl border bg-card p-4 text-sm shadow-soft">
                <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <p>
                  <Inline text={block.text} />
                </p>
              </aside>
            )
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6 marker:text-primary">
                {block.items.map((item) => (
                  <li key={item}>
                    <Inline text={item} />
                  </li>
                ))}
              </ul>
            )
        }
      })}
    </div>
  )
}

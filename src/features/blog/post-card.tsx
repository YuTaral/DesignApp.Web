import { Link } from "@tanstack/react-router"
import { CheckIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { BLOG_TOPIC_NAMES, ROUTES } from "@/lib/constants"
import { getLanguage, t } from "@/lib/i18n"
import { readingMinutes } from "./blocks"
import { PostPicture } from "./post-picture"
import { PostVotes } from "./post-votes"
import type { BlogPost } from "./types"

/**
 * A post in the blog's list: its picture, topic, title, description and reading time, all one link to the post.
 * @param props.post - The post.
 * @param props.first - It is the first in the list, so its picture loads at once.
 * @param props.read - The signed-in user has read it: a "Read" label is shown.
 */
export function PostCard({ post, first = false, read = false }: { post: BlogPost; first?: boolean; read?: boolean }) {
  const text = post[getLanguage()]

  return (
    <article className="group/post relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-shadow duration-300 hover:shadow-float" data-blog-card={post.slug}>
      <div className="overflow-hidden">
        <PostPicture post={post} priority={first} sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 95vw" className="transition-transform duration-500 ease-out group-hover/post:scale-[1.04] motion-reduce:transition-none" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary">{BLOG_TOPIC_NAMES[post.topic]}</Badge>
          <span>{t("blog.minutesRead", { n: readingMinutes(text) })}</span>
          {read && (
            <span className="ml-auto inline-flex items-center gap-1 font-medium text-foreground" data-read-badge>
              <CheckIcon className="size-3.5 text-primary" aria-hidden />
              {t("blog.read")}
            </span>
          )}
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-balance">
          {/* The whole card is the link: this one's box is stretched over it. */}
          <Link to={ROUTES.blogPost} params={{ slug: post.slug }} className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:rounded-2xl">
            {text.title}
          </Link>
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{text.description}</p>
        <PostVotes slug={post.slug} className="mt-auto pt-3" />
      </div>
    </article>
  )
}

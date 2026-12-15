import { Link, useParams } from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon, NewspaperIcon } from "lucide-react"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { EmptyState } from "@/components/empty-state"
import { Page } from "@/components/page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { readingMinutes } from "@/features/blog/blocks"
import { PostBody } from "@/features/blog/post-body"
import { PostCard } from "@/features/blog/post-card"
import { PostPicture } from "@/features/blog/post-picture"
import { PostVotes } from "@/features/blog/post-votes"
import { ReadButton } from "@/features/blog/read-button"
import { useBlogReads } from "@/features/blog/api"
import { findPost, relatedPosts } from "@/features/blog/posts"
import { BLOG, BLOG_TOPIC_NAMES, ROUTES } from "@/lib/constants"
import { getLanguage, t } from "@/lib/i18n"

/**
 * Route `/blog/$slug`: one post, with its picture, topic, date and reading time, the text, a way into the builder and
 * more posts to read. An address with no post shows a short not-found page that leads back to the blog.
 */
export function BlogPostPage() {
  const { slug } = useParams({ from: ROUTES.blogPost })
  const { reads } = useBlogReads()
  const post = findPost(slug)

  if (!post) {
    return (
      <Page>
        <EmptyState
          look="page"
          icon={NewspaperIcon}
          title={t("blog.notFoundTitle")}
          text={t("blog.notFoundText")}
          action={
            <Button size="lg" asChild>
              <Link to={ROUTES.blog} search={{}}>
                {t("blog.allPosts")}
              </Link>
            </Button>
          }
        />
      </Page>
    )
  }

  const text = post[getLanguage()]
  const date = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "long" }).format(new Date(post.date))
  const more = relatedPosts(post, BLOG.relatedCount)

  return (
    <Page className="max-w-3xl">
      <Breadcrumbs>
        <Link to={ROUTES.blog} search={{}}>
          {t("nav.blog")}
        </Link>
      </Breadcrumbs>
      <article className="mt-4" data-blog-post={post.slug}>
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="secondary">{BLOG_TOPIC_NAMES[post.topic]}</Badge>
            <time dateTime={post.date}>{t("blog.published", { date })}</time>
            <span aria-hidden>·</span>
            <span>{t("blog.minutesRead", { n: readingMinutes(text) })}</span>
            <span className="ml-auto">
              <ReadButton slug={post.slug} />
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{text.title}</h1>
          <p className="text-lg text-pretty text-muted-foreground">{text.description}</p>
        </header>
        <div className="mt-8 overflow-hidden rounded-3xl border shadow-soft">
          <PostPicture post={post} priority sizes="(min-width: 768px) 720px, 95vw" />
        </div>
        <div className="mt-10">
          <PostBody body={text.body} />
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6" data-post-feedback>
          <PostVotes slug={post.slug} />
          <ReadButton slug={post.slug} />
        </div>
      </article>
      <aside className="mt-12 rounded-2xl border bg-card p-6 shadow-soft sm:p-8" data-blog-cta>
        <h2 className="text-xl font-semibold tracking-tight">{t("blog.ctaTitle")}</h2>
        <p className="mt-2 max-w-xl text-sm text-pretty text-muted-foreground">{t("blog.ctaText")}</p>
        <Button size="lg" className="mt-4" asChild>
          <Link to={ROUTES.build} search={{}}>
            {t("blog.ctaButton")}
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </Button>
      </aside>
      {more.length > 0 && (
        <section className="mt-14" aria-labelledby="blog-more">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="blog-more" className="text-2xl font-semibold tracking-tight">
              {t("blog.keepReading")}
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to={ROUTES.blog} search={{}}>
                <ArrowLeftIcon data-icon="inline-start" />
                {t("blog.allPosts")}
              </Link>
            </Button>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {more.map((other) => (
              <PostCard key={other.slug} post={other} read={reads.has(other.slug)} />
            ))}
          </div>
        </section>
      )}
    </Page>
  )
}

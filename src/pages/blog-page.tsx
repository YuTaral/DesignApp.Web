import { useEffect, useRef } from "react"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { AnimatePresence, MotionConfig } from "motion/react"

import { Page, PageTitle } from "@/components/page"
import { Pager } from "@/components/pager"
import { PillTabs } from "@/components/pill-tabs"
import { useBlogReads } from "@/features/blog/api"
import { AnimatedPost } from "@/features/blog/animated-post"
import { pageOf, postsOf } from "@/features/blog/posts"
import { BLOG_TOPICS, type BlogTopic } from "@/features/blog/types"
import { BLOG, BLOG_TOPIC_NAMES, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * Route `/blog`: the posts as cards, newest first, `BLOG.pageSize` to a page, with tabs to show one topic. The topic and
 * the page are in the address (`?topic=`, `?page=`), so a link, a reload or Back keeps them. A signed-in user sees which
 * posts they have read.
 */
export function BlogPage() {
  const search = useSearch({ from: ROUTES.blog })
  const navigate = useNavigate({ from: ROUTES.blog })
  const { reads } = useBlogReads()
  const top = useRef<HTMLDivElement>(null)
  const firstPage = useRef(search.page)
  const { posts, page, pages } = pageOf(postsOf(search.topic), search.page ?? 1, BLOG.pageSize)
  const tabs = [{ id: "all", name: t("blog.topicAll") }, ...BLOG_TOPICS.map((topic) => ({ id: topic, name: BLOG_TOPIC_NAMES[topic] }))]

  // A new page brings the top of the list back into view, so the new cards are seen arriving.
  useEffect(() => {
    if (firstPage.current === search.page) {
      return
    }

    firstPage.current = search.page
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [search.page])

  return (
    <MotionConfig reducedMotion="user">
    <Page>
      <PageTitle eyebrow={t("blog.eyebrow")} title={t("blog.heading")} description={t("blog.intro")} />
      <div ref={top} className="mt-8 scroll-mt-20">
        <PillTabs
          label={t("blog.topics")}
          tabs={tabs}
          value={search.topic ?? "all"}
          onPick={(id) => {
            // A new topic starts on its first page.
            void navigate({ search: { topic: id === "all" ? undefined : (id as BlogTopic), page: undefined }, replace: true })
          }}
        />
      </div>
      {posts.length === 0 ? (
        <p className="mt-10 text-muted-foreground">{t("blog.empty")}</p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label={t("blog.postsList")} data-blog-list>
          <AnimatePresence mode="popLayout">
            {posts.map((post, i) => (
              <AnimatedPost key={post.slug} look="grid" index={i} post={post} first={i < 3} read={reads.has(post.slug)} />
            ))}
          </AnimatePresence>
        </div>
      )}
      {pages > 1 && (
        <Pager
          page={page}
          pages={pages}
          label={t("blog.pages")}
          link={(to, content) => (
            <Link to={ROUTES.blog} search={(previous: { topic?: BlogTopic }) => ({ topic: previous.topic, page: to > 1 ? to : undefined })}>
              {content}
            </Link>
          )}
          data-blog-pager
        />
      )}
    </Page>
    </MotionConfig>
  )
}

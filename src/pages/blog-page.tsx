import { Link, useNavigate, useSearch } from "@tanstack/react-router"

import { Page, PageTitle } from "@/components/page"
import { Pager } from "@/components/pager"
import { PillTabs } from "@/components/pill-tabs"
import { useBlogReads } from "@/features/blog/api"
import { PostCard } from "@/features/blog/post-card"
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
  const { posts, page, pages } = pageOf(postsOf(search.topic), search.page ?? 1, BLOG.pageSize)
  const tabs = [{ id: "all", name: t("blog.topicAll") }, ...BLOG_TOPICS.map((topic) => ({ id: topic, name: BLOG_TOPIC_NAMES[topic] }))]

  return (
    <Page>
      <PageTitle eyebrow={t("blog.eyebrow")} title={t("blog.heading")} description={t("blog.intro")} />
      <div className="mt-8">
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
          {posts.map((post, i) => (
            <PostCard key={post.slug} post={post} first={i < 3} read={reads.has(post.slug)} />
          ))}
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
  )
}

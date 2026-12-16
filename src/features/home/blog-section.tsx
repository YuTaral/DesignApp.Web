import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { AnimatePresence, motion, MotionConfig } from "motion/react"
import { ArrowRightIcon, NewspaperIcon } from "lucide-react"

import { PillTabs } from "@/components/pill-tabs"
import { Button } from "@/components/ui/button"
import { useBlogReads } from "@/features/blog/api"
import { AnimatedPost } from "@/features/blog/animated-post"
import { POSTS, postsOf } from "@/features/blog/posts"
import { BLOG_TOPICS, isBlogTopic } from "@/features/blog/types"
import { HOME } from "@/features/home/home-constants"
import { BLOG_TOPIC_NAMES, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * The newest blog posts, as cards: the same section as the gallery's (a teal eyebrow, a serif heading, a button to the
 * whole thing, chips above) with the latest `HOME.blogPosts` posts of the chosen topic. A signed-in user sees which
 * ones they have read. This file is loaded after the page, so the posts' text is not in the first load.
 */
export default function BlogSection() {
  const [chip, setChip] = useState("all")
  const { reads } = useBlogReads()
  const posts = postsOf(isBlogTopic(chip) ? chip : undefined).slice(0, HOME.blogPosts)
  const chips = [{ id: "all", name: t("blog.topicAll") }, ...BLOG_TOPICS.map((topic) => ({ id: topic, name: BLOG_TOPIC_NAMES[topic] }))]

  return (
    <MotionConfig reducedMotion="user">
    <section aria-labelledby="blog-heading" className="space-y-5" data-home-blog>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal">{t("nav.blog")}</p>
          <h2 id="blog-heading" className="mt-1 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            {t("home.blogHeading")}
          </h2>
          <p className="mt-2 text-pretty text-muted-foreground">{t("home.blogText", { count: POSTS.length })}</p>
        </div>
        <Button variant="outline" asChild className="group">
          <Link to={ROUTES.blog} search={{}}>
            <NewspaperIcon data-icon="inline-start" />
            {t("home.readTheBlog")}
            <ArrowRightIcon data-icon="inline-end" className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </Link>
        </Button>
      </div>

      <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="w-fit [&>div]:flex-nowrap">
          <PillTabs label={t("blog.topics")} tabs={chips} value={chip} onPick={setChip} />
        </div>
      </div>

      {/* Keyed by the chip, as the gallery's mosaic is: a change fades the old cards out and the new ones rise in. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={chip}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          aria-label={t("blog.postsList")}
        >
          {posts.map((post, i) => (
            <AnimatedPost key={post.slug} look="mosaic" index={i} post={post} read={reads.has(post.slug)} />
          ))}
        </motion.div>
      </AnimatePresence>
    </section>
    </MotionConfig>
  )
}

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import type { Plugin } from "vite"
import { POSTS } from "../src/features/blog/posts"
import { BLOG_SEO, postPath, renderListPage, renderPostPage, robotsTxt, sitemapXml } from "../src/features/blog/seo"

/** The address used when none is set (`SITE_URL`): replace it with the real one when the site is published. */
const DEFAULT_SITE_URL = "https://designapp.example"

/**
 * After a build, writes the pages crawlers need beside the app: a real HTML page for the blog and for each post (the
 * built `index.html` with the post's title, description, sharing tags and text in it), `sitemap.xml` and `robots.txt`.
 * The app still opens on these addresses and takes the page over as usual. Set `SITE_URL` to the site's address.
 */
export function blogSeo(): Plugin {
  let outDir = ""

  return {
    name: "designapp-blog-seo",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const siteUrl = process.env.SITE_URL ?? DEFAULT_SITE_URL
      const template = readFileSync(path.join(outDir, "index.html"), "utf8")
      const write = (file: string, content: string) => {
        mkdirSync(path.dirname(path.join(outDir, file)), { recursive: true })
        writeFileSync(path.join(outDir, file), content)
      }

      if (!process.env.SITE_URL) {
        console.warn(`[designapp] SITE_URL is not set: the sitemap and canonical links use ${DEFAULT_SITE_URL}`)
      }

      write(`${BLOG_SEO.path}/index.html`, renderListPage(template, POSTS, siteUrl))

      for (const post of POSTS) {
        write(`${postPath(post.slug)}/index.html`, renderPostPage(template, post, siteUrl))
      }

      write("sitemap.xml", sitemapXml(siteUrl, POSTS))
      write("robots.txt", robotsTxt(siteUrl))
    },
  }
}

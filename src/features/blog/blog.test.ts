import { describe, expect, it } from "vitest"

import { bodyHtml, inlineHtml, inlineParts, readingMinutes } from "./blocks"
import { POSTS, findPost, pageOf, postsOf, relatedPosts } from "./posts"
import { articleJsonLd, renderListPage, renderPostPage, robotsTxt, sitemapXml } from "./seo"
import { BLOG_TOPICS, isBlogTopic, type Block } from "./types"

/** The names of the files in `public/showcase` (only the names are used: the files are not loaded). */
const SHOWCASE = Object.keys(import.meta.glob("../../../public/showcase/*")).map((file) => file.split("/").at(-1))
const SITE = "https://example.com"
const TEMPLATE = `<html><head><title>DesignApp</title><meta name="description" content="x" /></head><body><div id="root"></div></body></html>`
/** Pages of the app a post may link to. */
const APP_PATHS = ["/build", "/redesign", "/library", "/designs", "/"]

/** The addresses written as links in a list of blocks. */
function links(body: Block[]) {
  return body.flatMap((block) => (block.type === "ul" ? block.items : [block.text])).flatMap((line) => inlineParts(line).flatMap((part) => (part.href ? [part.href] : [])))
}

describe("the blog's posts", () => {
  it("have unique, address-safe slugs and a known topic", () => {
    const slugs = POSTS.map((post) => post.slug)

    expect(new Set(slugs).size).toBe(slugs.length)

    for (const post of POSTS) {
      expect(post.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(isBlogTopic(post.topic)).toBe(true)
      expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it("are newest first, with at least one post in every topic", () => {
    const dates = POSTS.map((post) => post.date)

    expect(dates).toEqual([...dates].sort().reverse())

    for (const topic of BLOG_TOPICS) {
      expect(postsOf(topic).length).toBeGreaterThan(0)
    }
  })

  it("have a title and a description short enough for search results, in both languages", () => {
    for (const post of POSTS) {
      for (const text of [post.en, post.bg]) {
        expect(text.title.length).toBeGreaterThan(10)
        expect(text.title.length).toBeLessThanOrEqual(90)
        expect(text.description.length).toBeGreaterThan(50)
        expect(text.description.length).toBeLessThanOrEqual(175)
      }
    }
  })

  it("read alike in both languages: the same headings, lists and links", () => {
    for (const post of POSTS) {
      const shape = (body: Block[]) => body.map((block) => (block.type === "ul" ? `ul${block.items.length}` : block.type))

      expect(shape(post.bg.body), post.slug).toEqual(shape(post.en.body))
      expect(links(post.bg.body), post.slug).toEqual(links(post.en.body))
    }
  })

  it("link only to the app's own pages", () => {
    for (const post of POSTS) {
      for (const href of [...links(post.en.body), ...links(post.bg.body)]) {
        const other = href.startsWith("/blog/") ? findPost(href.slice("/blog/".length)) : undefined

        expect(other ? href : APP_PATHS.find((path) => path === href), `${post.slug}: ${href}`).toBe(href)
      }
    }
  })

  it("are long enough to be worth reading", () => {
    for (const post of POSTS) {
      expect(readingMinutes(post.en), post.slug).toBeGreaterThanOrEqual(1)
      expect(post.en.body.filter((block) => block.type === "h2").length, post.slug).toBeGreaterThanOrEqual(3)
    }
  })

  it("each have their own picture, in every size and format the page asks for", () => {
    const images = POSTS.map((post) => post.image)

    expect(new Set(images).size).toBe(images.length)

    for (const image of images) {
      for (const file of [`${image}.jpg`, `${image}-640.avif`, `${image}-1024.avif`, `${image}-640.webp`, `${image}-1024.webp`]) {
        expect(SHOWCASE, file).toContain(file)
      }
    }
  })

  it("find a post by its address and offer others to read next", () => {
    const first = POSTS[0]

    expect(findPost(first.slug)).toBe(first)
    expect(findPost("nope")).toBeUndefined()

    const more = relatedPosts(first, 2)

    expect(more).toHaveLength(2)
    expect(more.map((post) => post.slug)).not.toContain(first.slug)
    expect(more[0].topic).toBe(first.topic)
  })
})

describe("the list's pages", () => {
  it("cuts the posts into pages and keeps the page asked for inside them", () => {
    const first = pageOf(POSTS, 1, 6)
    const last = pageOf(POSTS, 99, 6)

    expect(first.posts).toHaveLength(6)
    expect(first.pages).toBe(Math.ceil(POSTS.length / 6))
    expect(last.page).toBe(first.pages)
    expect(pageOf(POSTS, 0, 6).page).toBe(1)
    expect(pageOf(POSTS, Number.NaN, 6).page).toBe(1)
    expect(pageOf([], 3, 6)).toEqual({ posts: [], page: 1, pages: 1 })
    expect([...Array(first.pages).keys()].flatMap((i) => pageOf(POSTS, i + 1, 6).posts)).toEqual(POSTS)
  })

  it("has more than one page of posts, and enough in each topic to page them", () => {
    expect(POSTS.length).toBeGreaterThan(6)

    for (const topic of BLOG_TOPICS) {
      expect(postsOf(topic).length).toBeGreaterThanOrEqual(5)
    }
  })
})

describe("a post's text as HTML", () => {
  it("writes links as anchors and escapes everything else", () => {
    expect(inlineHtml("Open the [builder](/build) <b>now</b> & see")).toBe('Open the <a href="/build">builder</a> &lt;b&gt;now&lt;/b&gt; &amp; see')
    expect(bodyHtml([{ type: "ul", items: ["a", "b"] }])).toBe("<ul><li>a</li><li>b</li></ul>")
  })

  it("splits a line into plain words and links", () => {
    expect(inlineParts("a [b](/c) d")).toEqual([{ text: "a " }, { text: "b", href: "/c" }, { text: " d" }])
    expect(inlineParts("plain")).toEqual([{ text: "plain" }])
  })
})

describe("the pages and files written for search engines", () => {
  it("gives a post's page its own title, description, address, sharing tags, structured data and text", () => {
    const post = POSTS[0]
    const page = renderPostPage(TEMPLATE, post, SITE)

    expect(page).toContain(`<title>${post.en.title} · DesignApp</title>`)
    expect(page).toContain(`content="${post.en.description}"`)
    expect(page).toContain(`<link rel="canonical" href="${SITE}/blog/${post.slug}" />`)
    expect(page).toContain('property="og:type" content="article"')
    expect(page).toContain('"@type":"BlogPosting"')
    expect(page).toContain("<h2>")
    expect(page).not.toContain('<div id="root"></div>')
  })

  it("lists every post on the blog's page and in the sitemap", () => {
    const list = renderListPage(TEMPLATE, POSTS, SITE)
    const sitemap = sitemapXml(SITE, POSTS)

    for (const post of POSTS) {
      expect(list).toContain(`href="/blog/${post.slug}"`)
      expect(sitemap).toContain(`<loc>${SITE}/blog/${post.slug}</loc>`)
    }

    expect(sitemap).toContain(`<loc>${SITE}/blog</loc>`)
  })

  it("keeps the API out of search and points to the sitemap", () => {
    const robots = robotsTxt(`${SITE}/`)

    expect(robots).toContain("Disallow: /api/")
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`)
  })

  it("never lets a title break out of the structured data", () => {
    const post = { ...POSTS[0], en: { ...POSTS[0].en, title: "</script><script>alert(1)</script>" } }
    const page = renderPostPage(TEMPLATE, post, SITE)

    expect(page).not.toContain("</script><script>")
    expect(articleJsonLd(post, post.en, "en", SITE).headline).toContain("alert")
  })
})

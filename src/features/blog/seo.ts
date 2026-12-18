import { bodyHtml, escapeHtml, readingMinutes } from "./blocks"
import type { BlogPost, PostText } from "./types"

/** What the blog's search and sharing tags say about the site; the same for the page written at build time and the one the app shows. */
export const BLOG_SEO = {
  /** The site's name, after a page's title. */
  siteName: "DesignApp",
  /** The blog list's title and description. */
  listTitle: "Interior design ideas, trends and how-tos",
  listDescription: "Design patterns, the latest interior trends and guides to planning a room in 3D with DesignApp.",
  /** The address of the blog. */
  path: "/blog",
  /** Where pictures for link previews are, under the site's address. */
  imageFolder: "/showcase",
  /** The pictures' extension. */
  imageExtension: ".jpg",
} as const

/**
 * The address of a post, below the site's.
 * @param slug - The post's address.
 */
export function postPath(slug: string) {
  return `${BLOG_SEO.path}/${slug}`
}

/**
 * A full address.
 * @param siteUrl - The site's address, such as `https://example.com`.
 * @param path - A path on the site.
 */
export function absoluteUrl(siteUrl: string, path: string) {
  return `${siteUrl.replace(/\/$/, "")}${path}`
}

/**
 * The picture a post shows when its link is shared.
 * @param siteUrl - The site's address.
 * @param post - The post.
 */
export function postImageUrl(siteUrl: string, post: BlogPost) {
  return absoluteUrl(siteUrl, `${BLOG_SEO.imageFolder}/${post.image}${BLOG_SEO.imageExtension}`)
}

/**
 * The structured data search engines read for an article, as an object.
 * @param post - The post.
 * @param text - Its text in the language shown.
 * @param language - That language's code.
 * @param siteUrl - The site's address.
 */
export function articleJsonLd(post: BlogPost, text: PostText, language: string, siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: text.title,
    description: text.description,
    image: postImageUrl(siteUrl, post),
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: language,
    mainEntityOfPage: absoluteUrl(siteUrl, postPath(post.slug)),
    author: { "@type": "Organization", name: BLOG_SEO.siteName },
    publisher: { "@type": "Organization", name: BLOG_SEO.siteName },
    timeRequired: `PT${readingMinutes(text)}M`,
  }
}

/** What a page written at build time needs to say about itself. */
export type SeoPage = {
  title: string
  description: string
  path: string
  type: "website" | "article"
  image: string
  jsonLd?: object
  /** The page's content as HTML, put in the app's root until the app takes over. */
  html: string
}

/**
 * The app's `index.html` made into one page's own: its title, description, address, sharing tags, structured data and
 * the words themselves, so a crawler that does not run scripts reads the page. The app then replaces them when it starts.
 * @param template - The built `index.html`.
 * @param page - What the page says.
 * @param siteUrl - The site's address.
 */
export function renderPage(template: string, page: SeoPage, siteUrl: string) {
  const title = `${page.title} · ${BLOG_SEO.siteName}`
  const url = absoluteUrl(siteUrl, page.path)
  const head = [
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<meta property="og:site_name" content="${BLOG_SEO.siteName}" />`,
    `<meta property="og:type" content="${page.type}" />`,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:image" content="${escapeHtml(page.image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(page.jsonLd ? [`<script type="application/ld+json">${JSON.stringify(page.jsonLd).replaceAll("<", "\\u003c")}</script>`] : []),
  ].join("\n    ")

  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" data-static-description content="${escapeHtml(page.description)}" />`)
    .replace("</head>", `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${page.html}</div>`)
}

/**
 * A post's page in English, the language of the written pages.
 * @param template - The built `index.html`.
 * @param post - The post.
 * @param siteUrl - The site's address.
 */
export function renderPostPage(template: string, post: BlogPost, siteUrl: string) {
  const html = `<article><h1>${escapeHtml(post.en.title)}</h1><p>${escapeHtml(post.date)}</p>\n${bodyHtml(post.en.body)}</article>`

  return renderPage(
    template,
    {
      title: post.en.title,
      description: post.en.description,
      path: postPath(post.slug),
      type: "article",
      image: postImageUrl(siteUrl, post),
      jsonLd: articleJsonLd(post, post.en, "en", siteUrl),
      html,
    },
    siteUrl
  )
}

/**
 * The blog list's page in English: each post's title and description, linked.
 * @param template - The built `index.html`.
 * @param posts - The posts, newest first.
 * @param siteUrl - The site's address.
 */
export function renderListPage(template: string, posts: BlogPost[], siteUrl: string) {
  const items = posts
    .map((post) => `<li><h2><a href="${postPath(post.slug)}">${escapeHtml(post.en.title)}</a></h2><p>${escapeHtml(post.en.description)}</p></li>`)
    .join("\n")

  return renderPage(
    template,
    {
      title: BLOG_SEO.listTitle,
      description: BLOG_SEO.listDescription,
      path: BLOG_SEO.path,
      type: "website",
      image: postImageUrl(siteUrl, posts[0]),
      html: `<h1>${escapeHtml(BLOG_SEO.listTitle)}</h1><ul>${items}</ul>`,
    },
    siteUrl
  )
}

/**
 * The sitemap search engines read to find the pages.
 * @param siteUrl - The site's address.
 * @param posts - The posts.
 */
export function sitemapXml(siteUrl: string, posts: BlogPost[]) {
  const entries: { path: string; lastmod?: string }[] = [
    { path: "/" },
    { path: "/library" },
    { path: "/about" },
    { path: "/faq" },
    { path: "/terms" },
    { path: "/privacy" },
    { path: BLOG_SEO.path, lastmod: posts[0]?.date },
    ...posts.map((post) => ({ path: postPath(post.slug), lastmod: post.date })),
  ]
  const urls = entries
    .map((entry) => `  <url><loc>${escapeHtml(absoluteUrl(siteUrl, entry.path))}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ""}</url>`)
    .join("\n")

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/**
 * The robots file: everything may be read except the API, and where the sitemap is.
 * @param siteUrl - The site's address.
 */
export function robotsTxt(siteUrl: string) {
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${absoluteUrl(siteUrl, "/sitemap.xml")}\n`
}

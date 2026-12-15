/** The topics a post is filed under: the blog's filter tabs, and each post's label. */
export const BLOG_TOPICS = ["design-patterns", "trends", "how-to"] as const

/** One of the blog's topics. */
export type BlogTopic = (typeof BLOG_TOPICS)[number]

/**
 * A piece of a post's text. Text may hold a link as `[words](/path)`, to a page of the app or another site; nothing else
 * is marked up, so a post reads the same on the page and in the prerendered HTML.
 */
export type Block =
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "tip"; text: string }
  | { type: "ul"; items: string[] }

/** A post in one language. */
export type PostText = {
  /** The heading, and the page's title. */
  title: string
  /** One or two sentences for the list and for search results (up to about 160 characters). */
  description: string
  body: Block[]
}

/** A post, in both of the app's languages. */
export type BlogPost = {
  /** The address's last part: `/blog/<slug>`. Lower case words joined by hyphens. */
  slug: string
  topic: BlogTopic
  /** When it was published, `YYYY-MM-DD`. */
  date: string
  /** A showcase picture (a name in `public/showcase`, without its extension) for the list and for link previews. */
  image: string
  en: PostText
  bg: PostText
}

/**
 * Whether a value is one of the blog's topics (a `?topic=` in an address may be anything).
 * @param value - The value to check.
 */
export function isBlogTopic(value: unknown): value is BlogTopic {
  return typeof value === "string" && (BLOG_TOPICS as readonly string[]).includes(value)
}

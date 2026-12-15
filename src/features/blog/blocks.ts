import type { Block, PostText } from "./types"

/** A part of a line of text: plain words, or a link. */
export type Inline = { text: string; href?: string }

/** `[words](address)`: how a link is written in a post's text. */
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g

/** How many words a person reads in a minute. */
const WORDS_PER_MINUTE = 200

/**
 * Splits a line of a post into plain words and links.
 * @param text - The line, which may hold `[words](address)`.
 */
export function inlineParts(text: string): Inline[] {
  const parts: Inline[] = []
  let from = 0

  for (const match of text.matchAll(LINK)) {
    if (match.index > from) {
      parts.push({ text: text.slice(from, match.index) })
    }

    parts.push({ text: match[1], href: match[2] })
    from = match.index + match[0].length
  }

  if (from < text.length) {
    parts.push({ text: text.slice(from) })
  }

  return parts
}

/**
 * Text made safe to put in HTML.
 * @param text - Any text.
 */
export function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
}

/**
 * A line of a post as HTML: its words escaped, its links as anchors.
 * @param text - The line.
 */
export function inlineHtml(text: string) {
  return inlineParts(text)
    .map((part) => (part.href ? `<a href="${escapeHtml(part.href)}">${escapeHtml(part.text)}</a>` : escapeHtml(part.text)))
    .join("")
}

/**
 * A post's body as HTML, for the page written at build time.
 * @param body - The post's blocks.
 */
export function bodyHtml(body: Block[]) {
  return body
    .map((block) => {
      switch (block.type) {
        case "h2":
          return `<h2>${inlineHtml(block.text)}</h2>`
        case "p":
          return `<p>${inlineHtml(block.text)}</p>`
        case "tip":
          return `<aside><p>${inlineHtml(block.text)}</p></aside>`
        case "ul":
          return `<ul>${block.items.map((item) => `<li>${inlineHtml(item)}</li>`).join("")}</ul>`
      }
    })
    .join("\n")
}

/**
 * The plain words of a block, links as their text.
 * @param block - The block.
 */
function blockText(block: Block) {
  const lines = block.type === "ul" ? block.items : [block.text]

  return lines.map((line) => inlineParts(line).map((part) => part.text).join("")).join(" ")
}

/**
 * How many minutes a post takes to read, at least one.
 * @param post - The post in one language.
 */
export function readingMinutes(post: PostText) {
  const words = [post.title, ...post.body.map(blockText)].join(" ").split(/\s+/).filter(Boolean).length

  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

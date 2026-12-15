import { post as sixtyThirtyTen } from "./posts/sixty-thirty-ten-color-rule"
import { post as smallRoomLayouts } from "./posts/small-room-layouts"
import { post as trends2027 } from "./posts/interior-trends-warm-minimalism"
import { post as japandi } from "./posts/japandi-and-scandinavian-style"
import { post as plan3d } from "./posts/plan-a-room-in-3d"
import { post as betterPhotos } from "./posts/get-better-room-photos"
import { post as focalPoint } from "./posts/focal-point-and-balance"
import { post as lighting } from "./posts/layered-lighting"
import { post as scale } from "./posts/scale-and-proportion"
import { post as secondhand } from "./posts/sustainable-and-secondhand-furniture"
import { post as earthy } from "./posts/earthy-colors-and-statement-walls"
import { post as curves } from "./posts/curved-furniture-and-soft-shapes"
import { post as restyle } from "./posts/restyle-a-room-with-ai"
import { post as share } from "./posts/share-designs-in-the-gallery"
import { post as wholeHome } from "./posts/plan-a-whole-home"
import type { BlogPost, BlogTopic } from "./types"

/** All the posts, newest first. To add one, write its file in `posts/` and list it here. */
export const POSTS: BlogPost[] = [
  sixtyThirtyTen, smallRoomLayouts, trends2027, japandi, plan3d, betterPhotos,
  focalPoint, lighting, scale, secondhand, earthy, curves, restyle, share, wholeHome,
].sort((a, b) =>
  b.date.localeCompare(a.date)
)

/**
 * The post with an address.
 * @param slug - The address's last part.
 */
export function findPost(slug: string) {
  return POSTS.find((post) => post.slug === slug)
}

/**
 * The posts of a topic (all of them for none), newest first.
 * @param topic - The topic, if only one is wanted.
 */
export function postsOf(topic?: BlogTopic) {
  return topic ? POSTS.filter((post) => post.topic === topic) : POSTS
}

/** One page of a list of posts. */
export type PostPage = {
  /** The posts on the page. */
  posts: BlogPost[]
  /** The page's number, from 1: the one asked for, kept inside the pages there are. */
  page: number
  /** How many pages the list has (at least 1). */
  pages: number
}

/**
 * A page of a list of posts.
 * @param posts - The whole list.
 * @param page - The page asked for, from 1; a number outside the pages is moved to the nearest one.
 * @param size - How many posts a page holds.
 */
export function pageOf(posts: BlogPost[], page: number, size: number): PostPage {
  const pages = Math.max(1, Math.ceil(posts.length / size))
  const shown = Math.min(Math.max(1, Math.trunc(page) || 1), pages)

  return { posts: posts.slice((shown - 1) * size, shown * size), page: shown, pages }
}

/**
 * Posts to read next: others of the same topic first, then the newest of the rest.
 * @param post - The post just read.
 * @param count - How many to offer.
 */
export function relatedPosts(post: BlogPost, count: number) {
  const others = POSTS.filter((other) => other.slug !== post.slug)

  return [...others.filter((other) => other.topic === post.topic), ...others.filter((other) => other.topic !== post.topic)].slice(0, count)
}

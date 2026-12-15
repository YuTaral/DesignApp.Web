import { cn } from "cn"

import type { BlogPost } from "./types"

/**
 * A post's picture, a showcase image in its best format, in the 4:3 frame the showcase pictures have.
 * @param props.post - The post.
 * @param props.alt - What the picture shows, for screen readers; empty when the title beside it says it already.
 * @param props.sizes - How wide it is shown, for the browser to pick the file.
 * @param props.priority - Load it at once (the picture at the top of a page).
 * @param props.className - Classes for the picture.
 */
export function PostPicture({ post, alt = "", sizes, priority = false, className }: { post: BlogPost; alt?: string; sizes: string; priority?: boolean; className?: string }) {
  const base = `/showcase/${post.image}`

  return (
    <picture>
      <source type="image/avif" srcSet={`${base}-640.avif 640w, ${base}-1024.avif 1024w`} sizes={sizes} />
      <source type="image/webp" srcSet={`${base}-640.webp 640w, ${base}-1024.webp 1024w`} sizes={sizes} />
      <img
        src={`${base}.jpg`}
        alt={alt}
        width={1024}
        height={768}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className={cn("aspect-[4/3] w-full object-cover", className)}
      />
    </picture>
  )
}

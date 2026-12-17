const sizes = "(min-width: 1152px) 614px, (min-width: 1024px) 54vw, 95vw"

/**
 * One side of a home page comparison, from `public/showcase` in AVIF, WebP or JPEG. Both sides share the same 4:3 frame.
 * @param props.name - The files' name in `public/showcase`, without width and extension.
 * @param props.alt - What the picture shows.
 * @param props.priority - Whether it is in the first view; the others load when they come near.
 */
export function ShowcasePicture({ name, alt, priority }: { name: string; alt: string; priority?: boolean }) {
  const base = `/showcase/${name}`

  return (
    <picture key={base}>
      <source type="image/avif" srcSet={`${base}-640.avif 640w, ${base}-1024.avif 1024w`} sizes={sizes} />
      <source type="image/webp" srcSet={`${base}-640.webp 640w, ${base}-1024.webp 1024w`} sizes={sizes} />
      <img src={`${base}.jpg`} alt={alt} width={1024} height={768} fetchPriority={priority ? "high" : undefined}
        loading={priority ? undefined : "lazy"} decoding="async" className="size-full object-cover" />
    </picture>
  )
}

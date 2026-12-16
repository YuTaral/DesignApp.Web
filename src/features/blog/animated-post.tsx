import type { ComponentProps, Ref } from "react"
import { motion } from "motion/react"

import { PostCard } from "./post-card"

/** How cards arrive: as the home page's gallery mosaic does, or as the gallery page's cards do. */
const LOOKS = {
  mosaic: { from: { opacity: 0, y: 20, scale: 0.97 }, step: 0.07, lift: -4 },
  grid: { from: { opacity: 0, y: 28, scale: 0.95 }, step: 0.04, lift: -5 },
}

/**
 * A post's card that rises in after the ones before it, lifts on hover and, in the grid, glides to its new place or
 * shrinks away when the list changes.
 * @param props.index - Its place in the list, for how long it waits to arrive.
 * @param props.look - Which of the gallery's two animations it follows.
 * @param props.ref - The card's box: `AnimatePresence` measures it to take a leaving card out of the flow.
 */
export function AnimatedPost({ index, look, ref, ...card }: ComponentProps<typeof PostCard> & { index: number; look: keyof typeof LOOKS; ref?: Ref<HTMLDivElement> }) {
  const { from, step, lift } = LOOKS[look]

  return (
    <motion.div
      ref={ref}
      layout={look === "grid" ? "position" : false}
      initial={from}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: "easeOut", delay: index * step } }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
      whileHover={{ y: lift, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.985 }}
      className="grid"
    >
      <PostCard {...card} />
    </motion.div>
  )
}

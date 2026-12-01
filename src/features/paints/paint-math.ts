import { hexToOklab } from "./oklab"
import type { Paint } from "./api"

/**
 * The paint closest to a color, by distance in OKLab (how different two colors look).
 * @param hex - The color, "#RRGGBB".
 * @param paints - The paints to choose from.
 * @returns The closest paint, or undefined when there are none.
 */
export function closestPaint(hex: string, paints: readonly Paint[]) {
  const target = hexToOklab(hex)
  let best: Paint | undefined
  let bestDistance = Infinity

  for (const paint of paints) {
    const color = hexToOklab(paint.color)
    const distance = (color.l - target.l) ** 2 + (color.a - target.a) ** 2 + (color.b - target.b) ** 2

    if (distance < bestDistance) {
      [best, bestDistance] = [paint, distance]
    }
  }

  return best
}

/**
 * Whether a paint matches a search: its code ("9010", "RAL 9010") or a word of its name ("white").
 * @param paint - The paint.
 * @param query - What the user typed.
 */
export function matchesPaint(paint: Paint, query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const text = `${paint.code} ${paint.name}`.toLowerCase()

  return words.every((word) => text.includes(word))
}

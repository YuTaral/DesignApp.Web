import { TILE_PATTERN, type TilePattern } from "@/lib/constants"
import type { RoomFittings, Worktop } from "../types"

/** The pattern inherited by both the room floor and its tiled areas. */
export function floorTilePattern(fittings: RoomFittings) {
  return fittings.floorTiles ?? fittings.tiles
}

/** The pattern inherited by tiled walls and tiled wall areas. */
export function wallTilePattern(fittings: RoomFittings) {
  return fittings.wallTiles ?? fittings.tiles
}

/** Resolves a unit's tiled backsplash from its own choice, the kitchen choice, or the room default. */
export function backsplashTilePattern(fittings?: RoomFittings, worktop?: Worktop | null) {
  return worktop?.backsplashTiles ?? fittings?.backsplashTiles ?? fittings?.tiles ?? TILE_PATTERN.Grid
}

/** Height of a repeat relative to its width. Flat-topped hexagons advance 1.5 radii across and √3 radii up. */
export function backsplashAspect(pattern: TilePattern) {
  return pattern === TILE_PATTERN.Hexagon ? 7 * Math.sqrt(3) / (8 * 1.5) : 1
}

/** One tile laid on the painted square: where it is and its size, in metres. */
type Laid = { x: number; y: number; w: number; h: number }
type Point = [number, number]
type Mosaic = { x: number; y: number; corners: Point[] }

/**
 * Paints tiles laid in a pattern on one square texture tile that repeats seamlessly: subway
 * tiles in a brick bond, herringbone, long tiles stacked vertically, or large-format tiles. Each tile is a little
 * lighter or darker than the next, on contrasting grout; tiles crossing an edge wrap round, so the
 * square repeats without a seam.
 * @param context - Where to paint.
 * @param color - The tiles' color, "#RRGGBB".
 * @param size - The square's size, in pixels.
 * @param metres - How many metres the square covers.
 * @param pattern - How the tiles are laid.
 * @param paint - Seeded color variation, shading and an optional grout color for ceramic backsplashes.
 */
export function paintTilePattern(
  context: CanvasRenderingContext2D, color: string, size: number, metres: number, pattern: TilePattern,
  paint: { random: () => number; shade: (color: string, factor: number) => string; groutColor?: string },
) {
  const { random, shade, groutColor } = paint
  const metre = size / metres
  const grout = Math.max(1, size / 256)
  const mosaic = mosaicLayout(pattern, metres)

  context.fillStyle = groutColor ?? shade(color, 1.18)
  context.fillRect(0, 0, size, size)

  if (mosaic) {
    context.strokeStyle = context.fillStyle
    context.lineWidth = grout
    context.lineJoin = "round"

    for (const tile of mosaic) {
      context.fillStyle = shade(color, 1 + (random() - 0.5) * 0.08)
      paintMosaicTile(context, tile, size, metre)
    }

    return
  }

  for (const tile of layout(pattern, metres)) {
    context.fillStyle = shade(color, 1 + (random() - 0.5) * 0.06)

    // Each tile at its place and, where it crosses an edge, again one square over, so the square repeats seamlessly.
    for (const dx of [0, -metres, metres]) {
      for (const dy of [0, -metres, metres]) {
        const [x, y] = [(tile.x + dx) * metre, (tile.y + dy) * metre]

        if (x < size && y < size && x + tile.w * metre > 0 && y + tile.h * metre > 0) {
          context.fillRect(x + grout / 2, y + grout / 2, tile.w * metre - grout, tile.h * metre - grout)
        }
      }
    }
  }
}

/** Draws polygon tiles at the texture seams as well as inside the repeat. */
function paintMosaicTile(context: CanvasRenderingContext2D, tile: Mosaic, size: number, metre: number) {
  const x = tile.x * metre
  const y = tile.y * metre
  const radius = Math.max(...tile.corners.map(([dx, dy]) => Math.max(Math.abs(dx), Math.abs(dy)))) * metre

  for (const dx of [0, -size, size]) {
    for (const dy of [0, -size, size]) {
      const [cx, cy] = [x + dx, y + dy]

      if (cx + radius < 0 || cy + radius < 0 || cx - radius > size || cy - radius > size) {
        continue
      }

      context.beginPath()
      tile.corners.forEach(([px, py], index) => {
        const [atX, atY] = [cx + px * metre, cy + py * metre]

        if (index === 0) {
          context.moveTo(atX, atY)
        } else {
          context.lineTo(atX, atY)
        }
      })
      context.closePath()
      context.fill()
      context.stroke()
    }
  }
}

/** Real polygon layouts on an exact square repeat, including the small inserts in octagon-and-dot. */
function mosaicLayout(pattern: TilePattern, metres: number): Mosaic[] | null {
  const tiles: Mosaic[] = []
  const diamond = (radius: number): Point[] => [[-radius, 0], [0, -radius], [radius, 0], [0, radius]]

  switch (pattern) {
    case TILE_PATTERN.Hexagon: {
      // Eight columns and seven courses put the hexagon's proportions close to regular while keeping an exact repeat.
      const [step, course] = [metres / 8, metres / 7]
      const [x, y] = [step * 2 / 3, course / 2]
      const corners: Point[] = [[-x, 0], [-x / 2, -y], [x / 2, -y], [x, 0], [x / 2, y], [-x / 2, y]]

      for (let col = 0; col < 8; col++) {
        for (let row = 0; row < 7; row++) {
          tiles.push({ x: col * step, y: (row + (col % 2) / 2) * course, corners })
        }
      }

      return tiles
    }
    case TILE_PATTERN.Diamond: {
      const radius = metres / 16
      const corners = diamond(radius)

      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 8; col++) {
          tiles.push({ x: (2 * col + row % 2) * radius, y: row * radius, corners })
        }
      }

      return tiles
    }
    case TILE_PATTERN.Octagon: {
      const size = metres / 7
      const edge = size / 2
      const flat = edge * (Math.SQRT2 - 1)
      const corners: Point[] = [[-edge, -flat], [-flat, -edge], [flat, -edge], [edge, -flat],
        [edge, flat], [flat, edge], [-flat, edge], [-edge, flat]]
      const insert = diamond(edge - flat)

      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 7; col++) {
          tiles.push({ x: col * size + edge, y: row * size + edge, corners })
          tiles.push({ x: col * size, y: row * size, corners: insert })
        }
      }

      return tiles
    }
    default:
      return null
  }
}

/**
 * Where the tiles of a pattern lie on a square of a size (in metres), each counted once: rows of 25 × 8.3 cm subway
 * tiles each shifted half a tile; herringbone of 25 × 12.5 cm tiles, each pair a step along a diagonal staircase
 * (horizontal, then vertical above it) and the staircases two steps apart; 8.3 × 25 cm tiles stacked straight; or
 * 67 × 100 cm large tiles in a grid.
 * @param pattern - How the tiles are laid.
 * @param metres - The square's size (a multiple of the tiles, so it repeats).
 */
function layout(pattern: TilePattern, metres: number): Laid[] {
  const tiles: Laid[] = []

  switch (pattern) {
    case TILE_PATTERN.Grid: {
      const side = metres / 4

      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          tiles.push({ x: col * side, y: row * side, w: side, h: side })
        }
      }

      break
    }
    case TILE_PATTERN.Subway: {
      const [w, h] = [metres / 8, metres / 24]

      for (let row = 0; row < 24; row++) {
        for (let col = 0; col < 8; col++) {
          tiles.push({ x: col * w + (row % 2 ? w / 2 : 0), y: row * h, w, h })
        }
      }

      break
    }
    case TILE_PATTERN.Herringbone: {
      const s = metres / 16

      // n steps up each staircase (16 make the square), j staircases across (4 make it).
      for (let n = 0; n < 16; n++) {
        for (let j = 0; j < 4; j++) {
          const [x, y] = [(n + 2 * j) * s, (n - 2 * j) * s]
          const wrap = (value: number) => ((value % metres) + metres) % metres

          tiles.push({ x: wrap(x), y: wrap(y), w: 2 * s, h: s }, { x: wrap(x), y: wrap(y + s), w: s, h: 2 * s })
        }
      }

      break
    }
    case TILE_PATTERN.VerticalStack: {
      const [w, h] = [metres / 24, metres / 8]

      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 24; col++) {
          tiles.push({ x: col * w, y: row * h, w, h })
        }
      }

      break
    }
    default: {
      const [w, h] = [metres / 3, metres / 2]

      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          tiles.push({ x: col * w, y: row * h, w, h })
        }
      }
    }
  }

  return tiles
}

import type { PointerEvent as ReactPointerEvent, SVGProps } from "react"

import { BUILDER, FLOOR_TILE_CM, ITEM_FORM, ITEM_SHAPE, TILE_PATTERN, type FloorType, type TilePattern } from "@/lib/constants"
import { isEllipticalTop, tableDisplayLabel, tabletopCorners } from "../room/table-top"
import type { Plan, PlanItem } from "../types"
import { cornerOutline, footprint, hasParts, legSide, partsOf } from "../room/builder-store"
import { stairLayout, stairPalette } from "../room/stairs"
import { isCeilingLight, spotGrid, trackHeads } from "../room/lights"
import { floorTileUrl } from "../scene/floor-texture"
import { ResizeHandle } from "./resize-handle"
import { wallOf, wallPoint } from "../room/room-outline"
import type { Part } from "../hooks/use-plan-gestures"
import { t, tn } from "@/lib/i18n"

/** Round or flat shapes that look the same from every side, so they get no front mark. */
const SIDELESS = new Set<string>([
  ITEM_SHAPE.Rug, ITEM_SHAPE.Plant, ITEM_SHAPE.Cylinder, ITEM_SHAPE.Lamp, ITEM_SHAPE.FloorZone,
  ITEM_SHAPE.PendantLight, ITEM_SHAPE.Spotlight, ITEM_SHAPE.Chandelier, ITEM_SHAPE.CeilingLamp, ITEM_SHAPE.TrackLight,
  ITEM_SHAPE.Staircase,
])

/** How wide a floor area's edge is to grab, in centimetres: wider than it is drawn, so it is easy to pick. */
const ZONE_EDGE_GRAB = 14

/** What a window, door or hung thing on the plan is drawn from. */
type WallMarkProps = {
  plan: Plan
  item: PlanItem & { wall: number }
  index: number
  chosen: boolean
  clashing: boolean
  onSelect: (event: ReactPointerEvent) => void
}

/** The four corners of a footprint seen from above, as which way each lies from the middle. */
const CORNERS = [
  { name: "se", x: 1, y: 1, cursor: "cursor-nwse-resize" },
  { name: "nw", x: -1, y: -1, cursor: "cursor-nwse-resize" },
  { name: "ne", x: 1, y: -1, cursor: "cursor-nesw-resize" },
  { name: "sw", x: -1, y: 1, cursor: "cursor-nesw-resize" },
] as const

/**
 * An object on the floor plan: its footprint in its color (outlined in red when it overlaps another), its name, its
 * front mark, and, when selected, its corner handles and part handles.
 * @param props.item - The object.
 * @param props.index - Its position in the plan's objects.
 * @param props.chosen - Whether it is selected.
 * @param props.clashing - Whether it overlaps another object.
 * @param props.text - The plan's label size, in centimetres.
 * @param props.tiles - How the room's tiles are laid (for a tiled floor area).
 * @param props.scope - Tells this room's patterns apart when several rooms are drawn together.
 * @param props.labelled - Whether its name and its front mark are drawn on it.
 * @param props.onStart - Starts moving it, resizing it from a corner, or resizing one of its parts.
 */
export function PlanObject({
  item,
  index,
  chosen,
  clashing,
  text,
  tiles = TILE_PATTERN.Grid,
  scope = "",
  labelled = true,
  onStart,
}: {
  item: PlanItem
  index: number
  chosen: boolean
  clashing: boolean
  text: number
  tiles?: TilePattern
  scope?: string
  labelled?: boolean
  onStart: (event: ReactPointerEvent, kind: "move" | "resize" | Part, corner?: { x: number; y: number }) => void
}) {
  const { width, depth } = footprint(item)
  // A floor area shows its material's pattern, at its real size, with a dashed edge.
  const zone = item.shape === ITEM_SHAPE.FloorZone
  const pattern = `zone-${scope}${index}`
  // A ceiling light hangs over the floor: see-through and dashed, its name only while selected.
  const light = isCeilingLight(item.shape)

  return (
    <g transform={`translate(${item.x} ${item.y})`} data-item={index} data-zone={zone || undefined} className="cursor-move" onPointerDown={(event) => onStart(event, "move")}>
      {zone && (
        <defs>
          <pattern id={pattern} patternUnits="userSpaceOnUse" width={FLOOR_TILE_CM} height={FLOOR_TILE_CM}>
            <image href={floorTileUrl(item.material as FloorType, item.color, undefined, tiles)} width={FLOOR_TILE_CM} height={FLOOR_TILE_CM} preserveAspectRatio="none" />
          </pattern>
        </defs>
      )}
      <Outline
        item={item}
        width={width}
        depth={depth}
        look={{
          fill: zone ? `url(#${pattern})` : item.color,
          fillOpacity: light ? 0.3 : item.shape === ITEM_SHAPE.Rug ? 0.75 : 0.95,
          strokeDasharray: zone ? "10 6" : light ? "6 4" : undefined,
          strokeWidth: clashing || chosen ? 4 : 1.5,
          className: clashing ? "stroke-destructive" : chosen ? "stroke-primary" : "stroke-black/30",
          "data-clash": clashing || undefined,
          "data-form": item.form,
        }}
      />
      {light && <LightGlyph item={item} />}
      {labelled && ((!zone && !light) || chosen) && <Label item={item} width={width} depth={depth} text={text} />}
      {labelled && hasFront(item) && <FrontMark item={item} width={width} depth={depth} text={text} />}
      {chosen &&
        CORNERS.map((corner) => (
          <ResizeHandle
            key={corner.name}
            corner={corner}
            x={(corner.x * width) / 2}
            y={(corner.y * depth) / 2}
            onStart={(event) => onStart(event, "resize", corner)}
          />
        ))}
      {chosen && hasParts(item) && <PartHandles item={item} onStart={(event, part) => onStart(event, part)} />}
    </g>
  )
}

/**
 * A ceiling light's mark over everything on the plan (the furniture under it hides its object, which takes its clicks):
 * its dashed outline and its bulbs, spots or track heads. Clicks pass through it.
 * @param props.item - The ceiling light.
 * @param props.index - Its position in the plan's objects.
 * @param props.chosen - Whether it is selected.
 */
export function CeilingLightMark({ item, index, chosen }: { item: PlanItem; index: number; chosen: boolean }) {
  const { width, depth } = footprint(item)

  return (
    <g transform={`translate(${item.x} ${item.y})`} className="pointer-events-none" data-light-mark={index}>
      <Outline
        item={item}
        width={width}
        depth={depth}
        look={{ fill: "none", strokeDasharray: "6 4", strokeWidth: chosen ? 3 : 1.5, className: chosen ? "stroke-primary" : "stroke-black/40" }}
      />
      <LightGlyph item={item} />
    </g>
  )
}

/**
 * What a ceiling light looks like from below, in its middle and turned as it is: a bulb for a pendant or flush lamp, a
 * ring of candles for a chandelier, each recessed spotlight of a row or grid, or a track's rail and heads.
 * @param props.item - The ceiling light.
 */
function LightGlyph({ item }: { item: PlanItem }) {
  const M = BUILDER.lightMark
  const [w, d] = [item.width, item.depth]
  const paint = { fill: M.fill, stroke: M.stroke, strokeWidth: 1.5 }
  // A spotlight or spot head: a small ring with a dot, unlike a resize handle.
  const spot = (key: number, x: number, y: number) => (
    <g key={key}>
      <circle cx={x} cy={y} r={M.spot} fill="none" stroke={M.stroke} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={M.dot} fill={M.stroke} />
    </g>
  )
  let marks: React.ReactNode

  if (item.shape === ITEM_SHAPE.Spotlight) {
    const { across, deep } = spotGrid(item)

    marks = Array.from({ length: across * deep }, (_, n) => {
      const [c, r] = [n % across, Math.floor(n / across)]

      return spot(n, across === 1 ? 0 : -w / 2 + (c * w) / (across - 1), deep === 1 ? 0 : -d / 2 + (r * d) / (deep - 1))
    })
  } else if (item.shape === ITEM_SHAPE.TrackLight) {
    const heads = trackHeads(item)

    marks = (
      <>
        <line x1={-w / 2} y1={0} x2={w / 2} y2={0} stroke={M.stroke} strokeWidth={3} />
        {Array.from({ length: heads }, (_, n) => spot(n, -w / 2 + (w * (n + 0.5)) / heads, 0))}
      </>
    )
  } else if (item.shape === ITEM_SHAPE.Chandelier) {
    const ring = Math.min(w, d) * 0.35

    marks = (
      <>
        <circle r={ring} fill="none" stroke={M.stroke} strokeWidth={1.5} />
        {Array.from({ length: BUILDER.scene.lights.chandelier.arms }, (_, n) => {
          const turn = (n / BUILDER.scene.lights.chandelier.arms) * Math.PI * 2

          return spot(n, Math.cos(turn) * ring, Math.sin(turn) * ring)
        })}
      </>
    )
  } else {
    marks = <circle r={Math.max(M.bulb, Math.min(w, d) * 0.22)} {...paint} />
  }

  return <g transform={`rotate(${item.rotation})`}>{marks}</g>
}

/**
 * A floor area's dashed edge and name, drawn above the rugs (its fill lies under them): grabbing its edge selects and
 * moves it even where a rug covers all of it.
 * @param props.item - The floor area.
 * @param props.index - Its position in the plan's objects.
 * @param props.text - The plan's label size, in centimetres.
 * @param props.onStart - Starts moving it.
 */
export function ZoneEdge({ item, index, text, onStart }: { item: PlanItem; index: number; text: number; onStart: (event: ReactPointerEvent) => void }) {
  const { width, depth } = footprint(item)
  const box = { x: -width / 2, y: -depth / 2, width, height: depth }

  return (
    <g transform={`translate(${item.x} ${item.y})`} data-zone-edge={index} className="cursor-move" onPointerDown={onStart}>
      <rect {...box} fill="none" stroke="transparent" strokeWidth={ZONE_EDGE_GRAB} style={{ pointerEvents: "stroke" }} />
      <rect {...box} fill="none" strokeWidth={1.5} strokeDasharray="10 6" className="pointer-events-none stroke-black/40" />
      <Label item={item} width={width} depth={depth} text={text} />
    </g>
  )
}

/**
 * An object's name in its middle, outlined in the background color so it reads on any fill.
 * @param props.item - The object.
 * @param props.width - Its footprint across, in centimetres.
 * @param props.depth - Its footprint down, in centimetres.
 * @param props.text - The plan's label size, in centimetres.
 */
function Label({ item, width, depth, text }: { item: PlanItem; width: number; depth: number; text: number }) {
  return (
    <text
      y={text / 3}
      textAnchor="middle"
      fontSize={labelSize(item, width, depth, text)}
      className="pointer-events-none fill-foreground"
      style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 3, strokeOpacity: 0.7 }}
    >
      {tableDisplayLabel(item)}
    </text>
  )
}

/**
 * An object's outline from above, around its middle: an L (its run along the back and the leg at its right end before
 * turning), a P (an L whose leg widens into a chaise at its front end), an ellipse, or a rectangle (rounded off for round shapes).
 * @param props.item - The object.
 * @param props.width - Its footprint across, in centimetres (already turned).
 * @param props.depth - Its footprint down, in centimetres (already turned).
 * @param props.look - Its fill, stroke and data attributes.
 */
function Outline({ item, width, depth, look }: { item: PlanItem; width: number; depth: number; look: SVGProps<SVGElement> & Record<`data-${string}`, unknown> }) {
  if (item.shape === ITEM_SHAPE.Staircase) {
    return <StairsOutline item={item} look={look} />
  }

  const corners = tabletopCorners(item.form, item.width, item.depth)

  if (isEllipticalTop(item.form)) {
    return <ellipse rx={width / 2} ry={depth / 2} {...(look as SVGProps<SVGEllipseElement>)} />
  }

  if (corners) {
    return <polygon points={corners.map((point) => point.join(",")).join(" ")} transform={`rotate(${item.rotation})`}
      strokeLinejoin="round" {...(look as SVGProps<SVGPolygonElement>)} />
  }

  if (hasParts(item)) {
    // Drawn before turning from its parts (mirrored for a leg on the left), then turned like the object: SVG turns
    // clockwise on screen, as the plan does. Dashed lines show where the parts meet.
    const { runDepth: run, legWidth: leg, chaiseDepth } = partsOf(item)!
    const [w, d] = [item.width, item.depth]
    const cd = item.form === ITEM_FORM.PShaped ? chaiseDepth : 0

    return (
      <g transform={`rotate(${item.rotation}) scale(${legSide(item)} 1)`}>
        <polygon points={cornerOutline(item).map((p) => p.join(",")).join(" ")} strokeLinejoin="round" {...(look as SVGProps<SVGPolygonElement>)} />
        <g className="pointer-events-none stroke-black/30" strokeDasharray="6 5" strokeWidth={1.5}>
          <line x1={w / 2 - leg} y1={-d / 2} x2={w / 2 - leg} y2={-d / 2 + run} />
          {cd > 0 && <line x1={w / 2 - leg} y1={d / 2 - cd} x2={w / 2} y2={d / 2 - cd} />}
        </g>
      </g>
    )
  }

  const round = item.shape === ITEM_SHAPE.Cylinder || item.shape === ITEM_SHAPE.Plant

  return <rect x={-width / 2} y={-depth / 2} width={width} height={depth} rx={round ? Math.min(width, depth) / 2 : 4} {...(look as SVGProps<SVGRectElement>)} />
}

/**
 * A staircase from above: its steps (a spiral's wedges round its post) in its color, and a dashed line with an arrowhead
 * climbing from the bottom step to the top one. Drawn before turning, then turned like the object. A box or ellipse over its
 * whole footprint holds its outline and lets a click on the empty corner of an L or a U pick it too.
 * @param props.item - The staircase.
 * @param props.look - Its fill, stroke and data attributes.
 */
function StairsOutline({ item, look }: { item: PlanItem; look: SVGProps<SVGElement> & Record<`data-${string}`, unknown> }) {
  const { treads, wedges, radius } = stairLayout(item.form, item.width, item.depth, item.height)
  const spiral = wedges.length > 0
  const centers = spiral
    ? wedges.map((wedge) => ({ x: Math.cos((wedge.from + wedge.to) / 2) * radius * 0.62, y: Math.sin((wedge.from + wedge.to) / 2) * radius * 0.62 }))
    : treads.map((tread) => ({ x: tread.x, y: tread.y }))
  const last = centers.at(-1)!
  const before = centers.at(-2) ?? last
  const angle = (Math.atan2(last.y - before.y, last.x - before.x) * 180) / Math.PI
  const step = { fill: stairPalette(item).step, className: "stroke-black/35", strokeWidth: 1, strokeLinejoin: "round" as const }
  const wedgePath = (from: number, to: number) =>
    `M0 0 L${radius * Math.cos(from)} ${radius * Math.sin(from)} A${radius} ${radius} 0 0 1 ${radius * Math.cos(to)} ${radius * Math.sin(to)} Z`

  return (
    <g transform={`rotate(${item.rotation})`} data-stairs={item.form}>
      {spiral
        ? <ellipse rx={item.width / 2} ry={item.depth / 2} {...(look as SVGProps<SVGEllipseElement>)} fillOpacity={0.25} />
        : <rect x={-item.width / 2} y={-item.depth / 2} width={item.width} height={item.depth} rx={4} {...(look as SVGProps<SVGRectElement>)} fillOpacity={0.25} />}
      {treads.map((tread, index) => (
        <rect key={index} x={tread.x - tread.width / 2} y={tread.y - tread.depth / 2} width={tread.width} height={tread.depth} {...step} />
      ))}
      {wedges.map((wedge, index) => <path key={index} d={wedgePath(wedge.from, wedge.to)} {...step} />)}
      {spiral && <circle r={Math.max(4, radius * 0.1)} className="fill-foreground/60" />}
      <g className="pointer-events-none stroke-foreground" fill="none" strokeWidth={2.5} strokeOpacity={0.75}>
        <polyline points={centers.map((c) => `${c.x},${c.y}`).join(" ")} strokeDasharray="7 5" strokeLinejoin="round" />
        <polygon points="0,0 -12,-7 -12,7" transform={`translate(${last.x} ${last.y}) rotate(${angle})`} className="fill-foreground" strokeLinejoin="round" data-stairs-up />
      </g>
    </g>
  )
}

/**
 * The handles of a selected L- or P-shaped object's parts, each resizing one part: on the back run's front edge (its
 * depth), on the corner leg's inner edge (its width) and, for a P, at the chaise's inner corner (its width and depth).
 * @param props.item - The object.
 * @param props.onStart - Starts dragging a part's handle.
 */
function PartHandles({ item, onStart }: { item: PlanItem; onStart: (event: ReactPointerEvent, part: Part) => void }) {
  const { runDepth: run, legWidth: leg, chaiseWidth, chaiseDepth } = partsOf(item)!
  const [w, d] = [item.width, item.depth]
  const cd = item.form === ITEM_FORM.PShaped ? chaiseDepth : 0
  const handles: { part: Part; x: number; y: number; label: string }[] = [
    { part: "run", x: -leg / 2, y: -d / 2 + run, label: t("builder.backRunDepth") },
    { part: "leg", x: w / 2 - leg, y: (-d / 2 + run + d / 2 - cd) / 2, label: t("builder.cornerLegWidth") },
  ]

  if (item.form === ITEM_FORM.PShaped) {
    handles.push({ part: "chaise", x: w / 2 - chaiseWidth, y: d / 2 - cd, label: t("builder.chaiseSize") })
  }

  return (
    <g transform={`rotate(${item.rotation}) scale(${legSide(item)} 1)`}>
      {handles.map(({ part, x, y, label }) => (
        <circle
          key={part}
          cx={x}
          cy={y}
          r={8}
          className="cursor-move fill-background stroke-primary"
          strokeWidth={3}
          data-part-handle={part}
          aria-label={label}
          onPointerDown={(event) => onStart(event, part)}
        >
          <title>{t("builder.dragResizePart", { label })}</title>
        </circle>
      ))}
    </g>
  )
}

/**
 * Which way an object's front faces on the plan, as a unit step: down at rotation 0, left at 90, up at 180, right at 270.
 * @param item - The object.
 */
function facingOf(item: PlanItem) {
  const turn = (item.rotation * Math.PI) / 180

  return { x: -Math.round(Math.sin(turn)), y: Math.round(Math.cos(turn)) }
}

/**
 * The size of the front mark, in centimetres: a bit smaller than the labels, and small enough for the object.
 * @param width - The footprint across.
 * @param depth - The footprint down.
 * @param text - The plan's label size.
 */
function markSize(width: number, depth: number, text: number) {
  return Math.max(7, Math.min(text * 0.7, width / 3, depth / 3))
}

/**
 * The size of an object's name on the plan: as big as the plan's labels, small enough to fit across the object, and,
 * when its front mark sits at its left or right end, small enough to fit between them.
 * @param item - The object.
 * @param width - The footprint across.
 * @param depth - The footprint down.
 * @param text - The plan's label size.
 */
function labelSize(item: PlanItem, width: number, depth: number, text: number) {
  const marked = hasFront(item) && facingOf(item).x !== 0
  const room = marked ? Math.max(width / 3, width - 3 * markSize(width, depth, text)) : width

  return Math.min(text, (room / Math.max(4, tableDisplayLabel(item).length)) * 1.6)
}

/** The front mark's triangle, pointing down (the front at rotation 0), in units of the mark's size around its middle. */
const FRONT_TRIANGLE = "-0.55,-0.35 0.55,-0.35 0,0.45"

/**
 * Whether an object has a front to mark on the plan.
 * @param item - The object.
 */
function hasFront(item: PlanItem) {
  return !SIDELESS.has(item.shape) && !isEllipticalTop(item.form)
}

/**
 * A small arrow inside an object's footprint, at the middle of its front edge and pointing out of it, so its turn is
 * clear on the plan. At rotation 0 the front faces the plan's front wall (down), at 90 the left wall, at 180 the back
 * wall and at 270 the right wall.
 * @param props.item - The object.
 * @param props.width - Its footprint across, in centimetres (already turned).
 * @param props.depth - Its footprint down, in centimetres (already turned).
 * @param props.text - The plan's label size, in centimetres.
 */
function FrontMark({ item, width, depth, text }: { item: PlanItem; width: number; depth: number; text: number }) {
  const facing = facingOf(item)
  const size = markSize(width, depth, text)
  // From the middle to just inside the front edge.
  const reach = Math.max(0, (facing.x !== 0 ? width : depth) / 2 - size * 0.75)

  return (
    <polygon
      points={FRONT_TRIANGLE}
      transform={`translate(${facing.x * reach} ${facing.y * reach}) rotate(${item.rotation}) scale(${size})`}
      vectorEffect="non-scaling-stroke"
      strokeLinejoin="round"
      className="pointer-events-none fill-foreground"
      style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 2.5, strokeOpacity: 0.8 }}
      data-front-mark={item.rotation}
    />
  )
}

/**
 * What the arrow on the plan's objects means, shown in the plan's corner while any object has one.
 * @param props.items - The objects drawn on the plan.
 */
export function FrontLegend({ items }: { items: PlanItem[] }) {
  if (!items.some(hasFront)) {
    return null
  }

  return (
    <p className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg border bg-card/90 px-2 py-1 text-xs text-muted-foreground" data-front-legend>
      <svg viewBox="-0.6 -0.4 1.2 0.9" className="h-2 w-2.5 fill-foreground" aria-hidden>
        <polygon points={FRONT_TRIANGLE} />
      </svg>
      {t("builder.frontLegend")}
    </p>
  )
}

/**
 * A window or door in its wall on the plan: glass in its frame color, or a door with the arc it opens along. Clicking
 * it selects it, and the page shows its wall.
 * @param props.plan - The room.
 * @param props.item - The window or door.
 * @param props.index - Its position in the plan's objects.
 * @param props.chosen - Whether it is selected.
 * @param props.clashing - Whether it covers another window, door or hung thing on its wall (then it is outlined in red).
 * @param props.onSelect - Selects it.
 */
export function Opening({ plan, item, index, chosen, clashing, onSelect }: WallMarkProps) {
  const wall = wallOf(plan, item.wall)
  const middle = wallPoint(plan, item.wall, item.x)
  const across = wall.dx !== 0
  // Its rectangle in the wall band, centered on the wall's line just outside the floor.
  const [cx, cy] = [middle.x - (wall.nx * BUILDER.planWallCm) / 2, middle.y - (wall.ny * BUILDER.planWallCm) / 2]
  const [w, h] = across ? [item.width, BUILDER.planWallCm] : [BUILDER.planWallCm, item.width]
  // A door's swing: a quarter circle into the room from its hinge, at its left end seen from inside.
  const inward = [wall.nx, wall.ny]
  const hinge = wallPoint(plan, item.wall, item.x - item.width / 2)
  const reach = item.width
  const open = { x: hinge.x + inward[0] * reach, y: hinge.y + inward[1] * reach }
  const shut = { x: hinge.x + wall.dx * reach, y: hinge.y + wall.dy * reach }
  // The arc turns from the open leaf to the closed one the short way round (clockwise on screen when the cross is positive).
  const sweep = inward[0] * (shut.y - hinge.y) - inward[1] * (shut.x - hinge.x) > 0 ? 1 : 0

  return (
    <g data-item={index} data-opening={item.shape} data-clash={clashing || undefined} className="cursor-pointer" onPointerDown={onSelect}>
      {item.shape === ITEM_SHAPE.Door && (
        <path
          d={`M ${hinge.x} ${hinge.y} L ${open.x} ${open.y} A ${reach} ${reach} 0 0 ${sweep} ${shut.x} ${shut.y}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeDasharray="6 5"
          className="pointer-events-none text-foreground"
        />
      )}
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        fill={item.shape === ITEM_SHAPE.Window ? BUILDER.scene.glass : item.color}
        stroke={item.shape === ITEM_SHAPE.Window ? item.color : "black"}
        strokeOpacity={item.shape === ITEM_SHAPE.Window ? 1 : 0.4}
        strokeWidth={chosen ? 0 : 3}
      />
      {(chosen || clashing) && <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="none" strokeWidth={4} className={clashing ? "stroke-destructive" : "stroke-primary"} />}
    </g>
  )
}

/**
 * A thing hung on a wall, seen from above: a strip along the wall as deep as it sticks out, in its color and dashed (it
 * hangs above the floor, so floor objects may stand under it). Clicking it selects it, and the page shows its wall.
 * @param props.plan - The room.
 * @param props.item - The hung object.
 * @param props.index - Its position in the plan's objects.
 * @param props.chosen - Whether it is selected.
 * @param props.clashing - Whether it covers another window, door or hung thing on its wall (then it is outlined in red).
 * @param props.onSelect - Selects it.
 * @param props.part - What is drawn: the mark seen on top of everything ("look", which lets clicks through), or the
 *   place that takes its clicks, under the objects standing on the floor ("hit"), so a base cabinet under an upper
 *   cabinet is still picked where it is clicked, and the upper cabinet where nothing stands under it.
 */
export function Hung({ plan, item, index, chosen, clashing, onSelect, part }: WallMarkProps & { part: "look" | "hit" }) {
  const wall = wallOf(plan, item.wall)
  const [a, b] = [wallPoint(plan, item.wall, item.x - item.width / 2), wallPoint(plan, item.wall, item.x + item.width / 2)]
  // At least a few centimetres deep, so a flat picture can still be seen and clicked.
  const deep = Math.max(item.depth, 8)
  const corners = [a, b, { x: b.x + wall.nx * deep, y: b.y + wall.ny * deep }, { x: a.x + wall.nx * deep, y: a.y + wall.ny * deep }]
  const points = corners.map((p) => `${p.x},${p.y}`).join(" ")

  if (part === "hit") {
    return (
      <polygon points={points} fill="transparent" className="cursor-pointer" data-hung-hit={index} onPointerDown={onSelect}>
        <title>{`${tn(item.label)}, ${Math.round(item.elevation)} cm above the floor`}</title>
      </polygon>
    )
  }

  return (
    <g data-item={index} data-hung={item.shape} data-clash={clashing || undefined} className="pointer-events-none">
      <polygon
        points={points}
        fill={item.color}
        fillOpacity={0.75}
        strokeDasharray="5 4"
        strokeWidth={chosen || clashing ? 4 : 2}
        className={clashing ? "stroke-destructive" : chosen ? "stroke-primary" : "stroke-black/40"}
      />
    </g>
  )
}

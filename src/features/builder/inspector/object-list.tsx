import { tn } from "@/lib/i18n"
import type { ReactNode } from "react"

import type { CatalogObject } from "../types"
import { isWallShape } from "../room/builder-store"
import { startCatalogDrag } from "../catalog/catalog-drag"
import { ObjectThumbnail } from "./object-thumbnail"

/**
 * Objects to click (which opens the dialog to choose their type, color and size) or drag onto the plan or a wall (their
 * usual type).
 * @param props.objects - The objects.
 * @param props.disabled - Whether an object can't be added now (the room is full, or it goes on a wall and none is open).
 * @param props.onChoose - Opens the dialog for an object.
 * @param props.note - A line under an object's name, such as the rooms it is usual in; none when missing.
 * @param props.trailing - Something after an object's row, such as a Remove button; none when missing.
 * @param props.draggable - Whether objects can be dragged onto the plan (not from inside a dialog, which covers it).
 */
export function ObjectList({
  objects,
  disabled,
  onChoose,
  note,
  trailing,
  draggable = true,
}: {
  objects: CatalogObject[]
  disabled: (object: CatalogObject) => boolean
  onChoose: (object: CatalogObject) => void
  note?: (object: CatalogObject) => string
  trailing?: (object: CatalogObject) => ReactNode
  draggable?: boolean
}) {
  return (
    <ul className="grid grid-cols-1 gap-1">
      {objects.map((object) => (
        <li key={object.key} className="flex items-center gap-1">
          <button
            type="button"
            draggable={draggable && !disabled(object)}
            disabled={disabled(object)}
            data-catalog={object.key}
            onDragStart={(event) => {
              startCatalogDrag(event, object)
              event.dataTransfer.effectAllowed = "copy"
            }}
            onClick={() => onChoose(object)}
            className="flex min-w-0 flex-1 cursor-grab items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[11px] leading-snug outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing disabled:opacity-50"
          >
            <ObjectThumbnail object={object} />
            <span className="min-w-0 flex-1">
              <span className="block break-words first-letter:uppercase">{tn(object.label)}</span>
              {note && <span className="block text-[10px] text-muted-foreground">{note(object)}</span>}
              {object.variants.length <= 1 && (
                <span className="block text-[10px] text-muted-foreground tabular-nums">
                  {`${object.width}×${isWallShape(object.shape) ? object.height : object.depth}`}
                </span>
              )}
            </span>
          </button>
          {trailing?.(object)}
        </li>
      ))}
    </ul>
  )
}

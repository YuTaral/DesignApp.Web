import { starterRoom } from "@/features/builder/room/starter-room"
import type { NewPlan } from "@/features/builder/types"
import { FLOOR_HOMES, FLOOR_PLANS, FLOOR_TYPE, FLOOR_WET_ROOMS, ROOM_TYPE_NAMES, type FloorColors, type FloorHome, type RoomType } from "@/lib/constants"
import type { FloorPlace } from "./types"

/**
 * The rooms a new floor starts with: each room type's own size, the walls and floors of one color style, and a name
 * (numbered when a type comes twice).
 * @param home - The home: which rooms.
 * @param colors - The walls, floor and tiles all of them share.
 * @param furnished - Whether each starts with doors, windows and furniture (the suggested layout), or empty.
 * @param designId - The design they are for.
 */
export function floorRooms(home: FloorHome, colors: FloorColors, furnished: boolean, designId: string): NewPlan[] {
  const types: readonly RoomType[] = FLOOR_HOMES[home]

  return types.map((roomType, index) => {
    const { walls } = starterRoom(roomType)
    const [width, length] = FLOOR_PLANS[home].sizes?.[index] ?? [walls.width, walls.length]
    const wet = FLOOR_WET_ROOMS.includes(roomType)
    const same = types.filter((type) => type === roomType).length
    const number = types.slice(0, index + 1).filter((type) => type === roomType).length

    return {
      name: same > 1 ? `${ROOM_TYPE_NAMES[roomType]} ${number}` : ROOM_TYPE_NAMES[roomType],
      roomType,
      ...walls,
      width,
      length,
      designId,
      furnish: furnished,
      wallColor: colors.wall,
      floorType: wet ? FLOOR_TYPE.Tiles : FLOOR_TYPE.Parquet,
      floorColor: wet ? colors.tiles : colors.floor,
    }
  })
}

/**
 * Where the rooms of a home go on the floor (its template), from the top left of the floor.
 * @param home - The home.
 * @param built - The rooms that were built, by their place in the home (a room that failed is left out).
 */
export function placesOf(home: FloorHome, built: readonly number[]): Omit<FloorPlace, "planId">[] {
  const places = built.map((index) => FLOOR_PLANS[home].places[index])
  const [left, top] = [Math.min(...places.map((place) => place.x)), Math.min(...places.map((place) => place.y))]

  return places.map(({ x, y, turn }) => ({ x: x - left, y: y - top, turn }))
}

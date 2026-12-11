import { CountUp } from "@/features/home/count-up"
import { useLibrary } from "@/features/library/api"
import { ROOM_TYPE } from "@/lib/constants"

/** The numbers under the hero: what the app can build and what the sample houses hold. Hidden until the library loads. */
export function StatRow() {
  const houses = useLibrary().data

  if (!houses || houses.length === 0) {
    return null
  }

  const rooms = houses.reduce((count, house) => count + house.rooms.length, 0)
  const stats = [
    { value: Object.keys(ROOM_TYPE).length, label: "Room types to build" },
    { value: houses.length, label: "Sample houses in different styles" },
    { value: rooms, label: "Sample rooms to try in 3D" },
  ]

  return (
    <dl className="grid grid-cols-3 gap-4 border-y py-8 text-center" data-stat-row>
      {stats.map(({ value, label }) => (
        <div key={label}>
          <dd className="order-first font-heading text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
            <CountUp value={value} />
          </dd>
          <dt className="mt-1 text-xs text-pretty text-muted-foreground sm:text-sm">{label}</dt>
        </div>
      ))}
    </dl>
  )
}

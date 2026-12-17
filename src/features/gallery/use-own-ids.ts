import { useAccount } from "@/features/account/api"
import { useDesigns } from "@/features/designs/api"

/** The ids of the signed-in user's own designs and of the rooms in them, to tell their entries in the gallery apart. Empty for a guest. */
export function useOwnIds(): ReadonlySet<string> {
  const signedIn = useAccount().data?.signedIn === true
  const designs = useDesigns(signedIn).data

  if (!signedIn || !designs) {
    return new Set()
  }

  return new Set(designs.flatMap((design) => [design.id, ...design.rooms.map((room) => room.roomId)]))
}

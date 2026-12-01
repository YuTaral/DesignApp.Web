import { useAccount } from "@/features/account/api"
import { useDesign } from "@/features/designs/api"

/**
 * The design a new room goes into (`?design=`, from Add room on a design's page).
 * @param designId - The `?design=` id, if any; it counts only for a signed-in account.
 * @returns `signedIn`, and `target`, the design, once loaded.
 */
export function useTargetDesign(designId: string | undefined) {
  const signedIn = useAccount().data?.signedIn === true
  const target = useDesign(signedIn ? designId : undefined).data

  return { signedIn, target }
}

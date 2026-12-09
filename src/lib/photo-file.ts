import { MIME } from "@/lib/constants"

/**
 * Whether a file is a JPEG, PNG or WebP photo, by its type or, when the system gave none (or a generic one), by its ending. The API checks what the bytes really are.
 * @param file - The chosen file.
 */
export function isPhotoFile(file: File) {
  const type = file.type.toLowerCase()
  const name = file.name.toLowerCase()

  if ((MIME.photos as readonly string[]).includes(type) || (MIME.photoAliases as readonly string[]).includes(type)) {
    return true
  }

  return (type === "" || type === "application/octet-stream") && MIME.photoExtensions.some((ending) => name.endsWith(ending))
}

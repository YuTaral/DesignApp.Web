import { useState } from "react"
import { CheckIcon, DownloadIcon, LinkIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useGalleryRoom } from "@/features/gallery/api"
import { apiUrl } from "@/lib/api"
import { API, PHOTO_ACTIONS } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** What the buttons need of a photo: its address, its note, and the room it is of when several rooms' photos are saved together. */
export type ShownPhoto = { url: string; note: string; group?: string }

/**
 * The address of a photo that works for anyone: a library photo's own, or for one of the user's photos its library
 * address once its room is shared (on its own or in a public design). Null while there is none.
 * @param url - The photo's address.
 */
function usePublicUrl(url: string) {
  const own = API.ownRoomPhoto.exec(url)
  const shared = useGalleryRoom(own?.[1] ?? "", own !== null)

  if (!own) {
    return url
  }

  return shared.isSuccess ? `${API.galleryRoom(own[1])}${own[2]}` : null
}

/**
 * A name made safe for a file system: no characters it can't hold, one space between words, not too long.
 * @param text - The name.
 */
function safeName(text: string) {
  return text.replace(PHOTO_ACTIONS.unsafeName, " ").replace(/\s+/g, " ").trim().slice(0, PHOTO_ACTIONS.nameLength)
}

/**
 * The file name a photo downloads as: its note (or "photo"), made safe, with the extension of its type.
 * @param photo - The photo.
 * @param type - The MIME type the server sent it as.
 * @param number - Its place among those saved together, put first so the names stay apart and in order; none for a lone photo.
 */
function fileName(photo: ShownPhoto, type: string, number?: number) {
  const extension = PHOTO_ACTIONS.extensions[type] ?? PHOTO_ACTIONS.defaultExtension
  const base = safeName(photo.note) || t("photos.fileName")

  return `${number === undefined ? "" : `${String(number).padStart(2, "0")} `}${base}.${extension}`
}

/**
 * Saves a file in the browser's downloads.
 * @param blob - The file's content.
 * @param name - Its name.
 */
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), PHOTO_ACTIONS.revokeMs)
}

/**
 * Fetches a photo's picture.
 * @param photo - The photo.
 */
async function fetchPhoto(photo: ShownPhoto) {
  const response = await fetch(apiUrl(photo.url), { credentials: "include" })

  if (!response.ok) {
    throw new Error(String(response.status))
  }

  return response.blob()
}

/**
 * Copy link and Download for the photo shown: the link is the photo's full address, the download saves the picture
 * itself as a file named after its note. Copy link shows only for a photo other people can open. When there are other photos with it, Download first asks whether to save this
 * photo or all of them (one zip file). Both say what happened (a toast, and a tick on the link button for a moment).
 * @param props.photo - The photo shown: its address (relative, like the API's) and its note.
 * @param props.all - All the photos it belongs to (the shown one included), for "all of them"; none or one means Download saves just this one.
 * @param props.archiveName - The zip file's name, without its extension (what the photos are of).
 * @param props.className - Extra classes for the row (its place beside what is around it).
 * @param props.iconOnly - Shows the buttons as icons alone (named for screen readers and on hover), where there is little room.
 */
export function PhotoActions({ photo, all, archiveName, className, iconOnly }: { photo: ShownPhoto; all?: ShownPhoto[]; archiveName?: string; className?: string; iconOnly?: boolean }) {
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const [asking, setAsking] = useState(false)
  const several = (all?.length ?? 0) > 1
  const size = iconOnly ? "icon-sm" : "sm"
  const icon = iconOnly ? undefined : "inline-start"
  const publicUrl = usePublicUrl(photo.url)

  const copy = async () => {
    const link = new URL(apiUrl(publicUrl ?? photo.url), window.location.href).href

    try {
      await navigator.clipboard.writeText(link)
    } catch {
      toast.error(t("photos.copyFailed"))

      return
    }

    toast.success(t("photos.linkCopied"))
    setCopied(true)
    window.setTimeout(() => setCopied(false), PHOTO_ACTIONS.tickMs)
  }
  const downloadOne = async () => {
    setAsking(false)
    setSaving(true)

    try {
      const blob = await fetchPhoto(photo)

      save(blob, fileName(photo, blob.type))
    } catch {
      toast.error(t("photos.downloadFailed"))
    } finally {
      setSaving(false)
    }
  }
  const downloadAll = async () => {
    const photos = all ?? []

    setAsking(false)
    setSaving(true)

    try {
      const { zipSync } = await import("fflate")
      const blobs = await Promise.all(photos.map(fetchPhoto))
      const files: Record<string, Uint8Array> = {}

      for (const [i, blob] of blobs.entries()) {
        const folder = safeName(photos[i].group ?? "")
        const group = folder ? `${folder}/` : ""

        files[group + fileName(photos[i], blob.type, i + 1)] = new Uint8Array(await blob.arrayBuffer())
      }

      // The pictures are already compressed, so they are only stored.
      const zip = zipSync(files, { level: 0 })

      save(new Blob([zip as BlobPart], { type: "application/zip" }), `${safeName(archiveName ?? "") || t("photos.fileName")}.zip`)
    } catch {
      toast.error(t("photos.downloadFailed"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={cn("flex gap-1.5", className)} data-photo-actions>
      {publicUrl && (
        <Button type="button" variant="outline" size={size} onClick={copy} title={iconOnly ? t("photos.copyLink") : undefined} aria-label={iconOnly ? t("photos.copyLink") : undefined} data-copy-photo-link>
          {copied ? <CheckIcon data-icon={icon} /> : <LinkIcon data-icon={icon} />}
          {!iconOnly && t("photos.copyLink")}
        </Button>
      )}
      <Button type="button" variant="outline" size={size} disabled={saving} onClick={() => (several ? setAsking(true) : downloadOne())} title={iconOnly ? t("photos.download") : undefined} aria-label={iconOnly ? t("photos.download") : undefined} data-download-photo>
        <DownloadIcon data-icon={icon} />
        {!iconOnly && t("photos.download")}
      </Button>
      {several && (
        <Dialog open={asking} onOpenChange={setAsking}>
          <DialogContent data-download-choice>
            <DialogHeader>
              <DialogTitle>{t("photos.downloadTitle")}</DialogTitle>
              <DialogDescription>{t("photos.downloadText", { count: all?.length ?? 0 })}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={downloadOne} data-download-current>
                {t("photos.downloadThis")}
              </Button>
              <Button type="button" onClick={downloadAll} data-download-all>
                {t("photos.downloadAll", { count: all?.length ?? 0 })}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

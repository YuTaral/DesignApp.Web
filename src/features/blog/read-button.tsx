import { CheckIcon, CircleIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { errorMessage } from "@/lib/api"
import { t } from "@/lib/i18n"
import { useBlogReads, useSetBlogRead } from "./api"

/**
 * The button on a post that marks it as read, or takes the mark back. A guest has no marks, so nothing is shown.
 * @param props.slug - The post's address name.
 */
export function ReadButton({ slug }: { slug: string }) {
  const { signedIn, reads } = useBlogReads()
  const set = useSetBlogRead()

  if (!signedIn) {
    return null
  }

  const read = reads.has(slug)

  return (
    <Button
      type="button"
      variant={read ? "secondary" : "outline"}
      size="sm"
      aria-pressed={read}
      title={read ? t("blog.markUnread") : undefined}
      data-read-button
      onClick={() => {
        set.mutate({ slug, read: !read }, { onError: (error) => toast.error(errorMessage(error)) })
      }}
    >
      {read ? <CheckIcon data-icon="inline-start" className="text-primary" /> : <CircleIcon data-icon="inline-start" />}
      {read ? t("blog.read") : t("blog.markRead")}
    </Button>
  )
}

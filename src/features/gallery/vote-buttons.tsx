import { useNavigate, useRouterState } from "@tanstack/react-router"
import { motion } from "motion/react"
import { ThumbsDownIcon, ThumbsUpIcon } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { useAccount } from "@/features/account/api"
import { errorMessage } from "@/lib/api"
import { MESSAGES, ROUTES, VOTE, type GalleryKind, type Vote } from "@/lib/constants"
import { useVoteGallery, type GalleryVotes } from "./api"
import { t } from "@/lib/i18n"

/**
 * Like and dislike buttons of a public design or room, with their counts (see `VoteGroup`).
 * @param props.kind - Whether it is a design or a room.
 * @param props.id - Its id.
 * @param props.votes - What people think of it now.
 * @param props.className - Extra classes for the group.
 */
export function VoteButtons({ kind, id, votes, className }: { kind: GalleryKind; id: string; votes: GalleryVotes; className?: string }) {
  const vote = useVoteGallery()

  return (
    <VoteGroup
      votes={votes}
      pending={vote.isPending}
      className={className}
      onVote={(choice, onError) => {
        vote.mutate({ kind, id, pick: choice, current: votes }, { onError })
      }}
    />
  )
}

/**
 * Like and dislike buttons with their counts, for anything that can be voted on. A guest who presses one is asked to
 * sign in; a signed-in user's pick shows at once, and pressing it again takes it back.
 * @param props.votes - What people think of it now.
 * @param props.pending - Whether a vote is being saved.
 * @param props.onVote - Saves the user's pick; it is given what to do if saving fails.
 * @param props.className - Extra classes for the group.
 */
export function VoteGroup({
  votes,
  pending,
  onVote,
  className,
}: {
  votes: GalleryVotes
  pending: boolean
  onVote: (pick: Vote, onError: (error: Error) => void) => void
  className?: string
}) {
  const signedIn = useAccount().data?.signedIn === true
  const navigate = useNavigate()
  const here = useRouterState({ select: (state) => state.location.href })

  const pick = (choice: Vote) => {
    if (!signedIn) {
      toast(MESSAGES.galleryVoteSignIn, {
        action: {
          label: t("account.signIn"),
          onClick: () => {
            void navigate({ to: ROUTES.signIn, search: { redirect: here } })
          },
        },
      })

      return
    }

    onVote(choice, (error) => toast.error(errorMessage(error)))
  }

  return (
    <div role="group" aria-label={t("gallery.likeOrDislike")} className={cn("relative z-10 flex items-center gap-1.5", className)} data-vote-buttons>
      <VoteButton label={t("gallery.like")} icon={ThumbsUpIcon} count={votes.likes} pressed={votes.mine === VOTE.Like} tone="like" disabled={pending} onPress={() => pick(VOTE.Like)} />
      <VoteButton label={t("gallery.dislike")} icon={ThumbsDownIcon} count={votes.dislikes} pressed={votes.mine === VOTE.Dislike} tone="dislike" disabled={pending} onPress={() => pick(VOTE.Dislike)} />
    </div>
  )
}

/**
 * One of the two buttons: an icon that pops when it is chosen, and its count.
 * @param props.label - "Like" or "Dislike", for screen readers.
 * @param props.icon - The icon.
 * @param props.count - How many chose it.
 * @param props.pressed - Whether the user chose it.
 * @param props.tone - Which colours a chosen button takes.
 * @param props.disabled - Whether a vote is being saved.
 * @param props.onPress - Chooses it.
 */
function VoteButton({
  label,
  icon: Icon,
  count,
  pressed,
  tone,
  disabled,
  onPress,
}: {
  label: string
  icon: typeof ThumbsUpIcon
  count: number
  pressed: boolean
  tone: "like" | "dislike"
  disabled: boolean
  onPress: () => void
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={pressed}
      aria-label={`${label}, ${count}`}
      disabled={disabled}
      whileTap={{ scale: 0.9 }}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-full border bg-background/90 px-2.5 text-xs font-medium text-muted-foreground tabular-nums shadow-soft outline-none backdrop-blur-sm transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-70",
        pressed && tone === "like" && "border-primary bg-accent text-accent-foreground hover:text-accent-foreground",
        pressed && tone === "dislike" && "border-foreground/30 bg-muted text-foreground"
      )}
      data-vote={label.toLowerCase()}
      onClick={onPress}
    >
      {/* Pops when it becomes chosen (keyed, so it plays again each time). */}
      <motion.span key={String(pressed)} initial={pressed ? { scale: 0.6, rotate: tone === "like" ? -20 : 20 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 14 }} className="flex">
        <Icon className={cn("size-3.5", pressed && "fill-current")} aria-hidden />
      </motion.span>
      {count}
    </motion.button>
  )
}

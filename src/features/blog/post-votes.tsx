import { VoteGroup } from "@/features/gallery/vote-buttons"
import { useBlogVotes, useVoteBlogPost } from "./api"

/**
 * The like and dislike buttons of a post, with what people think of it now.
 * @param props.slug - The post's address name.
 * @param props.className - Extra classes for the group.
 */
export function PostVotes({ slug, className }: { slug: string; className?: string }) {
  const { votesOf } = useBlogVotes()
  const vote = useVoteBlogPost()
  const votes = votesOf(slug)

  return (
    <VoteGroup
      votes={votes}
      pending={vote.isPending}
      className={className}
      onVote={(pick, onError) => {
        vote.mutate({ slug, pick, current: votes }, { onError })
      }}
    />
  )
}

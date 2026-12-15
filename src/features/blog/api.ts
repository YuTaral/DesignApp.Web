import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useAccount } from "@/features/account/api"
import { getJson, sendJson } from "@/lib/api"
import { API, QUERY_KEYS, VOTE, type Vote } from "@/lib/constants"
import { votesAfter, type GalleryVotes } from "@/features/gallery/api"

/** Loads the slugs of the posts the signed-in user has read; nothing is asked for a guest (they have none). */
export function useBlogReads() {
  const account = useAccount()
  const query = useQuery({
    queryKey: QUERY_KEYS.blogReads,
    queryFn: ({ signal }) => getJson<string[]>(API.blogReads, signal),
    enabled: account.data?.signedIn === true,
  })

  return { signedIn: account.data?.signedIn === true, reads: new Set(query.data ?? []) }
}

/** Marks a post as read, or takes the mark back, showing it at once and undoing it if the API refuses. */
export function useSetBlogRead() {
  const queryClient = useQueryClient()
  const show = (slug: string, read: boolean) => {
    queryClient.setQueryData<string[]>(QUERY_KEYS.blogReads, (slugs = []) => (read ? [...new Set([...slugs, slug])] : slugs.filter((other) => other !== slug)))
  }

  return useMutation({
    mutationFn: ({ slug, read }: { slug: string; read: boolean }) => sendJson<void>("PUT", API.blogRead(slug), { read }),
    onMutate: ({ slug, read }) => {
      show(slug, read)
    },
    onError: (_error, { slug, read }) => {
      show(slug, !read)
    },
  })
}

/** What people think of one post (mirrors the API's BlogPostVotesResponse). */
export type BlogPostVotes = GalleryVotes & {
  /** The post's address name. */
  slug: string
}

/** Loads the likes and dislikes of the posts that have votes, with the user's own; open to guests. */
export function useBlogVotes() {
  const query = useQuery({
    queryKey: QUERY_KEYS.blogVotes,
    queryFn: ({ signal }) => getJson<BlogPostVotes[]>(API.blogVotes, signal),
  })
  const votesOf = (slug: string): GalleryVotes => {
    const found = query.data?.find((votes) => votes.slug === slug)

    return found ?? { likes: 0, dislikes: 0, mine: VOTE.None }
  }

  return { votesOf }
}

/** Likes or dislikes a post, showing the new count at once and putting the old one back if the API refuses. */
export function useVoteBlogPost() {
  const queryClient = useQueryClient()
  const show = (slug: string, votes: GalleryVotes) => {
    queryClient.setQueryData<BlogPostVotes[]>(QUERY_KEYS.blogVotes, (all = []) => [...all.filter((other) => other.slug !== slug), { slug, ...votes }])
  }

  return useMutation({
    mutationFn: ({ slug, pick, current }: { slug: string; pick: Vote; current: GalleryVotes }) =>
      sendJson<BlogPostVotes>("PUT", API.blogVote(slug), { vote: votesAfter(current, pick).mine }),
    onMutate: ({ slug, pick, current }) => {
      show(slug, votesAfter(current, pick))
    },
    onSuccess: (votes) => {
      show(votes.slug, votes)
    },
    onError: (_error, { slug, current }) => {
      show(slug, current)
    },
  })
}

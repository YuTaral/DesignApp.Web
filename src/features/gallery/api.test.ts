import { describe, expect, it } from "vitest"

import { VOTE } from "@/lib/constants"
import { votesAfter } from "./api"

describe("votesAfter", () => {
  it("adds a like to a fresh item", () => {
    expect(votesAfter({ likes: 2, dislikes: 1, mine: VOTE.None }, VOTE.Like)).toEqual({ likes: 3, dislikes: 1, mine: VOTE.Like })
  })

  it("takes the vote back when the same button is pressed again", () => {
    expect(votesAfter({ likes: 3, dislikes: 1, mine: VOTE.Like }, VOTE.Like)).toEqual({ likes: 2, dislikes: 1, mine: VOTE.None })
  })

  it("moves a like to a dislike", () => {
    expect(votesAfter({ likes: 3, dislikes: 1, mine: VOTE.Like }, VOTE.Dislike)).toEqual({ likes: 2, dislikes: 2, mine: VOTE.Dislike })
  })
})

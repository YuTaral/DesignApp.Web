/** One translated text: a string, or a pair for a count (`one` for 1, `other` for the rest; see `translate`). `{name}` marks a value to fill in. */
export type Message = string | { one: string; other: string }

/** What a message is filled in with: `{count}` also picks `one` or `other`. */
export type MessageValues = Record<string, string | number>

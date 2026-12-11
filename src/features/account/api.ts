import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { getJson, sendJson } from "@/lib/api"
import { API, QUERY_KEYS, TIMINGS } from "@/lib/constants"

/** Marks a mutation as one that holds the whole app until it is done (the global loading indicator). */
const BLOCKING = { blocking: true }

/** Who is signed in (mirrors the API's AccountResponse). */
export type Account = {
  /** Whether an account is signed in; otherwise the browser is a guest. */
  signedIn: boolean
  /** The account's email, when signed in. */
  email: string | null
}

/** An email and a password, for signing up or in. */
export type Credentials = { email: string; password: string }

/** The other ways to sign in (mirrors the API's AccountOptionsResponse). */
type AccountOptions = { googleClientId: string | null }

/** Loads the other ways to sign in this server offers. */
export function useAccountOptions() {
  return useQuery({
    queryKey: [...QUERY_KEYS.account, "options"],
    queryFn: ({ signal }) => getJson<AccountOptions>(API.accountOptions, signal),
    staleTime: Infinity,
  })
}

/** Signs in with Google's token. `passwordRemoved` says an old, unproven password was taken off the account. */
export function useGoogleSignIn() {
  const changed = useAccountChange()

  return useMutation({
    meta: BLOCKING,
    mutationFn: (accessToken: string) => sendJson<Account & { passwordRemoved: boolean }>("POST", API.googleSignIn, { accessToken }),
    onSuccess: ({ signedIn, email }) => changed({ signedIn, email }),
  })
}

/** Asks for an email with a link to choose a new password. Succeeds whether or not the email has an account. */
export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => sendJson<void>("POST", API.forgotPassword, { email }),
  })
}

/** Sets a new password from an emailed link; this browser is signed out, to sign in with it. */
export function useResetPassword() {
  const changed = useAccountChange()

  return useMutation({
    mutationFn: (reset: { email: string; token: string; password: string }) => sendJson<void>("POST", API.resetPassword, reset),
    onSuccess: () => changed({ signedIn: false, email: null }),
  })
}

/** Loads who is signed in. */
export function useAccount() {
  return useQuery({
    queryKey: QUERY_KEYS.account,
    queryFn: ({ signal }) => getJson<Account>(API.account, signal),
    staleTime: TIMINGS.accountStaleMs,
  })
}

/**
 * After signing up, in or out, everything cached belongs to someone else: the account is set
 * and all other data is fetched again (signing in also brings this browser's guest rooms along).
 */
function useAccountChange() {
  const queryClient = useQueryClient()

  return (account: Account) => {
    queryClient.setQueryData(QUERY_KEYS.account, account)
    void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== QUERY_KEYS.account[0] })
  }
}

/** Creates an account and signs in. Fails with the API's message (email taken, password too short). */
export function useSignUp() {
  const changed = useAccountChange()

  return useMutation({
    meta: BLOCKING,
    mutationFn: (credentials: Credentials) => sendJson<Account>("POST", API.signUp, credentials),
    onSuccess: changed,
  })
}

/** Signs in. Fails with the API's message (wrong email or password, locked for a few minutes). */
export function useSignIn() {
  const changed = useAccountChange()

  return useMutation({
    meta: BLOCKING,
    mutationFn: (credentials: Credentials) => sendJson<Account>("POST", API.signIn, credentials),
    onSuccess: changed,
  })
}

/** Signs out; the browser continues as a new guest. */
export function useSignOut() {
  const changed = useAccountChange()

  return useMutation({
    meta: BLOCKING,
    mutationFn: () => sendJson<void>("POST", API.signOut),
    onSuccess: () => changed({ signedIn: false, email: null }),
  })
}

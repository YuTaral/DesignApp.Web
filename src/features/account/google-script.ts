import { GOOGLE_SCRIPT } from "@/lib/constants"

/** Google's answer to a sign-in window: a token, or why there is none. */
type TokenAnswer = { access_token?: string; error?: string }

/** Opens Google's sign-in window. */
export type GoogleWindow = { requestAccessToken: () => void }

/** The part of Google's library the app uses. */
type GoogleOauth = {
  initTokenClient: (options: {
    client_id: string
    scope: string
    prompt: string
    callback: (answer: TokenAnswer) => void
    error_callback: (error: { type: string }) => void
  }) => GoogleWindow
}

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOauth } }
  }
}

let loading: Promise<GoogleOauth> | null = null

/** Adds Google's script to the page once; after a failure (blocked, offline) the next call tries again. */
function load() {
  loading ??= new Promise<GoogleOauth>((resolve, reject) => {
    const script = document.createElement("script")

    script.src = GOOGLE_SCRIPT
    script.async = true
    script.onload = () => (window.google ? resolve(window.google.accounts.oauth2) : reject(new Error("No Google sign-in")))
    script.onerror = () => {
      script.remove()
      loading = null
      reject(new Error("Google sign-in didn't load"))
    }
    document.head.append(script)
  })

  return loading
}

/**
 * Prepares Google's sign-in window, so a click can open it at once (browsers block windows opened later).
 * @param clientId - The app's Google client id.
 * @param onToken - Receives the token after the user picks an account.
 * @param onBlocked - Called when the browser didn't let the window open. Closing the window or declining says nothing.
 */
export async function googleWindow(clientId: string, onToken: (token: string) => void, onBlocked: () => void) {
  const google = await load()

  return google.initTokenClient({
    client_id: clientId,
    scope: "openid email",
    prompt: "select_account",
    callback: (answer) => {
      if (answer.access_token) {
        onToken(answer.access_token)
      }
    },
    error_callback: (error) => {
      if (error.type === "popup_failed_to_open") {
        onBlocked()
      }
    },
  })
}

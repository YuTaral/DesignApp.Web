import { HEADERS, HTTP_STATUS, LIMITS, MESSAGES, MIME } from "@/lib/constants"
import { getLanguage } from "@/lib/i18n"
import { holdForRequest } from "@/stores/busy-store"

/**
 * Base URL of DesignApp.Api. Empty by default: the dev server forwards /api to the API, so calls
 * stay on the page's own origin. Set VITE_API_URL only when the API is hosted on another origin.
 */
const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")

/**
 * Turns an API path into a full URL.
 * @param path - An API path such as `/api/rooms`.
 * @returns The URL to request.
 */
export function apiUrl(path: string) {
  return `${API_URL}${path}`
}

/** An error with a message that is safe and useful to show to the user. */
export class ApiError extends Error {
  /** The HTTP status, or 0 when the API couldn't be reached. */
  readonly status: number

  /**
   * @param status - The HTTP status, or 0 for a network failure.
   * @param message - The message to show the user.
   */
  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

/**
 * The fallback message for a status, used when the API sent no usable `detail`; read when needed, so it is in the
 * language in use.
 * @param status - The HTTP status.
 */
function statusMessage(status: number): string | undefined {
  const messages: Record<number, string> = {
    [HTTP_STATUS.notFound]: MESSAGES.notFound,
    [HTTP_STATUS.tooLarge]: MESSAGES.tooLarge,
    [HTTP_STATUS.tooManyRequests]: MESSAGES.tooManyRequests,
    [HTTP_STATUS.badGateway]: MESSAGES.network,
    [HTTP_STATUS.unavailable]: MESSAGES.network,
    [HTTP_STATUS.gatewayTimeout]: MESSAGES.network,
  }

  return messages[status]
}

/**
 * Builds an ApiError from a response status and its RFC 9457 problem details body, if any.
 * @param status - The HTTP status, or 0 for a network failure.
 * @param body - The parsed response body, if there was one.
 */
export function toApiError(status: number, body: unknown): ApiError {
  if (status === HTTP_STATUS.network) {
    return new ApiError(HTTP_STATUS.network, MESSAGES.network)
  }

  const detail = isProblem(body) ? body.detail : undefined
  // The API writes `detail` for user mistakes (4xx). Server errors never expose internals.
  const message =
    (status < HTTP_STATUS.serverError && detail) || statusMessage(status) || MESSAGES.serverError

  return new ApiError(status, message)
}

/**
 * Whether a response body looks like RFC 9457 problem details.
 * @param body - The parsed response body.
 */
function isProblem(body: unknown): body is { title?: string; detail?: string } {
  return typeof body === "object" && body !== null && ("title" in body || "detail" in body)
}

/** What one request to the API sends. */
type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE"
  /** The body's media type, when it has one that isn't a form (a form sets its own). */
  contentType?: string
  body?: BodyInit
  signal?: AbortSignal
  cache?: RequestCache
}

/**
 * Sends a request to the API and reads its JSON answer: the one place that turns a failed request into an ApiError
 * (an answer with an error status, or no answer at all; a request cancelled through its signal is passed on as is).
 * @param path - An API path such as `/api/rooms/123`.
 * @param options - The method, body, signal and cache mode.
 * @returns The parsed answer, or undefined when the API answered with no content (204).
 * @throws ApiError with a user-facing message when the request fails.
 */
async function request<T>(path: string, { method = "GET", contentType, body, signal, cache }: RequestOptions): Promise<T> {
  const headers: Record<string, string> = contentType ? { Accept: MIME.json, "Content-Type": contentType } : { Accept: MIME.json }

  // The API writes its messages in this language.
  headers[HEADERS.acceptLanguage] = getLanguage()

  const release = holdForRequest(body)
  let response: Response

  try {
    response = await fetch(apiUrl(path), { method, headers, body, signal, cache })
  } catch (error) {
    release()

    if (signal?.aborted) {
      throw error
    }

    throw toApiError(HTTP_STATUS.network, undefined)
  }

  release()

  if (!response.ok) {
    throw toApiError(response.status, await response.json().catch(() => undefined))
  }

  if (response.status === HTTP_STATUS.noContent) {
    return undefined as T
  }

  return (await response.json()) as T
}

/**
 * GETs JSON from the API.
 * @param path - An API path such as `/api/rooms/123`.
 * @param signal - Cancels the request.
 * @param cache - How the browser's HTTP cache is used ("no-cache" always asks the server); its default when missing.
 * @returns The parsed body.
 * @throws ApiError with a user-facing message when the request fails.
 */
export function getJson<T>(path: string, signal?: AbortSignal, cache?: RequestCache): Promise<T> {
  return request<T>(path, { signal, cache })
}

/**
 * Sends JSON to the API and reads the JSON answer.
 * @param method - The HTTP method, such as "POST".
 * @param path - An API path such as `/api/rooms/123/outline`.
 * @param body - What to send; nothing when undefined.
 * @returns The parsed answer, or undefined when the API answered with no content (204).
 * @throws ApiError with a user-facing message when the request fails.
 */
export function sendJson<T>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  return body === undefined ? request<T>(path, { method }) : request<T>(path, { method, contentType: MIME.json, body: JSON.stringify(body) })
}

/**
 * POSTs a multipart form (such as a file) to the API and reads the JSON answer.
 * @param path - An API path such as `/api/plans/123/generate`.
 * @param form - The form's fields and files.
 * @param method - The HTTP method; POST unless a PUT changes something.
 * @returns The parsed answer.
 * @throws ApiError with a user-facing message when the request fails.
 */
export function sendForm<T>(path: string, form: FormData, method: "POST" | "PUT" = "POST"): Promise<T> {
  return request<T>(path, { method, body: form })
}

/**
 * For toasts: ApiErrors carry a readable message; anything else gets a generic one.
 * @param error - Whatever was thrown.
 */
export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : MESSAGES.unknownError
}

/**
 * Whether the API answered that what was asked for isn't there (deleted, or never the user's).
 * @param error - Whatever was thrown.
 */
export function isMissing(error: unknown) {
  return error instanceof ApiError && error.status === HTTP_STATUS.notFound
}

/**
 * A query's retry rule for something that may have been deleted: a few more tries, but none for a 404, which asking
 * again won't change.
 * @param failureCount - How many tries failed so far.
 * @param error - Why the last one failed.
 */
export function retryUnlessMissing(failureCount: number, error: unknown) {
  return !isMissing(error) && failureCount < LIMITS.roomRetries
}

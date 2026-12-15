import { getLanguage, t } from "@/lib/i18n"

/** How dates are shown, such as "5 Nov 2026, 14:32", in the app's language (read when a date is formatted). */
export const dateFormat = {
  /**
   * Formats a date.
   * @param date - The date to show.
   */
  format(date: Date) {
    return new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" }).format(date)
  },
}

/**
 * "1 room", "3 rooms".
 * @param count - How many rooms.
 */
export const roomCount = (count: number) => t("home.roomCount", { count })

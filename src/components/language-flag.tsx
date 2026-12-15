import type { ReactElement } from "react"

import { LANGUAGE, type Language } from "@/lib/constants"

/** The drawings of the flags, by language: the United Kingdom's for English, Bulgaria's for Bulgarian. */
const FLAGS: Record<Language, ReactElement> = {
  [LANGUAGE.en]: (
    <svg viewBox="0 0 60 40" className="block size-full" aria-hidden>
      <clipPath id="flag-en-clip">
        <rect width="60" height="40" />
      </clipPath>
      <g clipPath="url(#flag-en-clip)">
        <rect width="60" height="40" fill="#012169" />
        <path d="M0 0 60 40M60 0 0 40" stroke="#fff" strokeWidth="8" />
        <path d="M0 0 60 40M60 0 0 40" stroke="#C8102E" strokeWidth="3" />
        <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" />
        <path d="M30 0v40M0 20h60" stroke="#C8102E" strokeWidth="8" />
      </g>
    </svg>
  ),
  [LANGUAGE.bg]: (
    <svg viewBox="0 0 60 40" className="block size-full" aria-hidden>
      <rect width="60" height="40" fill="#fff" />
      <rect y="13.34" width="60" height="26.66" fill="#00966E" />
      <rect y="26.67" width="60" height="13.33" fill="#D62612" />
    </svg>
  ),
}

/**
 * A language's flag as a small rounded picture, the same size as the text beside it.
 * @param props.code - The language.
 */
export function LanguageFlag({ code }: { code: Language }) {
  return <span className="block h-4 w-6 shrink-0 overflow-hidden rounded-[3px] border border-black">{FLAGS[code]}</span>
}

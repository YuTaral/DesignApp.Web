/** One part of a legal page: a heading, then paragraphs and/or a bulleted list. */
/** With `story`, the items are the captions of that animated walkthrough instead of a list. */
export type LegalSection = { heading: string; paragraphs?: string[]; items?: string[]; story?: string }

/** A legal page in one language. */
export type LegalDocument = { title: string; intro: string; sections: LegalSection[] }

/** A legal page in both languages. */
export type LegalTexts = { en: LegalDocument; bg: LegalDocument }

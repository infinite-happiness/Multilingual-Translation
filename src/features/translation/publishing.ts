import { sheetCell } from './sheet'

/** Optional publishing data of a translation; every field may stay empty. */
export interface Publishing {
  publisher: string
  originalTitle: string
  originalYear: string
  originalPublisher: string
  translatedBy: string
  /**
   * Where the source text can be found: a web address or a local path. It belongs to the translation itself, so it is not part of
   * PUBLISHING_FIELDS, is not shared with the folder and is left out of the copied publishing text.
   */
  sourceUrl: string
}

/** The keys of the publishing text fields, which are all of them except the source text URL. */
export type PublishingTextKey = Exclude<keyof Publishing, 'sourceUrl'>

export const PUBLISHING_FIELDS: { key: PublishingTextKey; label: string }[] = [
  { key: 'publisher', label: 'Publisher' },
  { key: 'originalTitle', label: 'Original title' },
  { key: 'originalYear', label: 'Original year' },
  { key: 'originalPublisher', label: 'Original publisher' },
  { key: 'translatedBy', label: 'Translated by' },
]

export const emptyPublishing = (): Publishing => ({ publisher: '', originalTitle: '', originalYear: '', originalPublisher: '', translatedBy: '', sourceUrl: '' })

/** The publishing data that a folder shares: everything except the source text URL, which differs per translation. */
export const forFolder = (publishing: Publishing): Publishing => ({ ...publishing, sourceUrl: '' })

/** The shared publishing data of a folder for a translation, which keeps the source text URL of its own. */
export const fromFolder = (shared: Publishing, own: Publishing): Publishing => ({ ...shared, sourceUrl: own.sourceUrl })

/** Whether the source text URL is a web address that the browser can open, as opposed to a local path. */
export const isWebAddress = (sourceUrl: string): boolean => /^https?:\/\/\S+$/i.test(sourceUrl.trim())

/** The fields that have a value, with their labels. */
export const filledFields = (publishing: Publishing) =>
  PUBLISHING_FIELDS.filter((field) => publishing[field.key].trim()).map((field) => ({ label: field.label, value: publishing[field.key].trim() }))

/** Free text, one line per filled field: "Publisher: Name". */
export const publishingText = (publishing: Publishing): string =>
  filledFields(publishing)
    .map((f) => `${f.label}: ${f.value}`)
    .join('\n')

/** One row per filled field for a Google Sheet: the label, then the value. */
export const publishingSheet = (publishing: Publishing): string =>
  filledFields(publishing)
    .map((f) => [f.label, f.value].map(sheetCell).join('\t'))
    .join('\n')

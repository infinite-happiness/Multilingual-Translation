import { PUBLISHING_VALUE_FIELDS, type Publishing, type PublishingValueKey } from './publishing'

/**
 * The distinct values that the publishing text fields have across the translations and the folders, for the buttons of the
 * Title step. Each list is sorted alphabetically. The source text URL and the notes have no list, as they differ for every translation.
 */
export type PublishingValues = Record<PublishingValueKey, string[]>

export const emptyPublishingValues = (): PublishingValues => ({ publisher: [], originalTitle: [], originalYear: [], originalPublisher: [], translatedBy: [] })

/**
 * The values with the ones of the given publishing data added. Values are compared as typed, apart from surrounding
 * whitespace, so different spellings stay available as separate buttons. Nothing is ever removed, and the same object
 * is returned when nothing is new, so that the screen does not update for nothing.
 */
export function addPublishingValues(values: PublishingValues, sources: Publishing[]): PublishingValues {
  let result = values
  for (const { key } of PUBLISHING_VALUE_FIELDS) {
    const known = new Set(values[key])
    const added = new Set<string>()
    for (const source of sources) {
      const value = source[key].trim()
      if (value && !known.has(value)) added.add(value)
    }
    if (added.size > 0) result = { ...result, [key]: [...values[key], ...added].sort((a, b) => a.localeCompare(b)) }
  }
  return result
}

/** The values of the given publishing data, which are all the values there are when it is the data of every translation and folder. */
export const collectPublishingValues = (sources: Publishing[]): PublishingValues => addPublishingValues(emptyPublishingValues(), sources)

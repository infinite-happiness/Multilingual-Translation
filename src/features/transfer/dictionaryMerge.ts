import { wordKey, type DictTranslation, type Dictionary } from '../dictionary/types'

export interface DictionaryMerge {
  /** The dictionary as it is after the import. */
  merged: Dictionary
  /** Words that the dictionary did not have. */
  newWords: number
  /** Translation rows added to words the dictionary already had. */
  newRows: number
  /** Links between words that were added. */
  newLinks: number
  /** Custom fields that the dictionary did not have. */
  newFields: number
  /** Words of the file that were left out because the dictionary has them as links to another word. */
  skipped: string[]
}

const lower = (text: string) => text.trim().toLowerCase()

// Two rows are the same row when the translation and both examples are the same, ignoring case and surrounding spaces.
const rowKey = (row: DictTranslation) => [row.text, row.exampleOriginal, row.exampleTranslated].map(lower).join('\u0000')

const isEmptyRow = (row: DictTranslation) => !row.text.trim() && !row.exampleOriginal.trim() && !row.exampleTranslated.trim()

/**
 * Adds an imported dictionary to the one of the app. Nothing that the app has is changed or removed: new words are
 * added, words that exist get the rows they did not have, and links are added for words that have no entry or link of their own.
 */
export function mergeDictionary(existing: Dictionary | undefined, imported: Dictionary): DictionaryMerge {
  const base: Dictionary = existing ?? { fields: [], words: {}, aliases: {} }
  const addedFields = imported.fields.filter((field) => !base.fields.some((known) => lower(known) === lower(field)))
  const fields = [...base.fields, ...addedFields]
  const words = { ...base.words }
  const aliases = { ...base.aliases }
  let newWords = 0
  let newRows = 0
  let newLinks = 0
  const skipped: string[] = []

  // The values of imported custom fields go under the name the dictionary uses for that field.
  const customOf = (custom: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(custom).flatMap(([name, value]): [string, string][] => {
        const field = fields.find((known) => lower(known) === lower(name))
        return field ? [[field, value]] : []
      }),
    )

  for (const entry of Object.values(imported.words)) {
    const key = wordKey(entry.word)
    if (key in aliases && !(key in words)) {
      skipped.push(entry.word)
      continue
    }

    // Rows are new when neither the word nor the file has them already. Every added row gets an id of its own.
    const current = words[key]
    const known = new Set((current?.translations ?? []).map(rowKey))
    const rows: DictTranslation[] = []
    for (const row of entry.translations) {
      if (isEmptyRow(row) || known.has(rowKey(row))) continue
      known.add(rowKey(row))
      rows.push({ ...row, id: crypto.randomUUID() })
    }

    if (current) {
      if (rows.length > 0) {
        words[key] = { ...current, translations: [...current.translations, ...rows] }
        newRows += rows.length
      }
    } else {
      words[key] = { ...entry, custom: customOf(entry.custom), translations: rows }
      newWords++
    }
  }

  for (const [alias, target] of Object.entries(imported.aliases)) {
    const from = wordKey(alias)
    const to = wordKey(target)
    if (from in words || from in aliases || !(to in words)) continue
    aliases[from] = to
    newLinks++
  }

  return { merged: { fields, words, aliases }, newWords, newRows, newLinks, newFields: addedFields.length, skipped }
}

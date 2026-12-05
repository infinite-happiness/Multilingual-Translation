import { wordKey, type DictTranslation, type DictWord, type Dictionary } from '../dictionary/types'

export interface DictionaryRowPlan {
  /** The row as it is in the file. It gets an id of its own when it is added. */
  row: DictTranslation
  take: boolean
}

export interface DictionaryWordPlan {
  key: string
  word: string
  /** Whether the dictionary has no entry for the word. */
  isNew: boolean
  /** Whether a new word is added. A word the dictionary has is never added again; it only gets rows. */
  take: boolean
  /** The rows that the dictionary does not have yet. */
  rows: DictionaryRowPlan[]
}

export interface DictionaryLinkPlan {
  alias: string
  target: string
  take: boolean
}

/** What an imported dictionary has that the dictionary of the app does not have, with a flag for each thing that tells whether it is imported. */
export interface DictionaryChanges {
  words: DictionaryWordPlan[]
  links: DictionaryLinkPlan[]
  /** Words of the file that were left out because the dictionary has them as links to another word. */
  skipped: string[]
}

const lower = (text: string) => text.trim().toLowerCase()

// Two rows are the same row when the translation and both examples are the same, ignoring case and surrounding spaces.
const rowKey = (row: DictTranslation) => [row.text, row.exampleOriginal, row.exampleTranslated].map(lower).join('\u0000')

const isEmptyRow = (row: DictTranslation) => !row.text.trim() && !row.exampleOriginal.trim() && !row.exampleTranslated.trim()

const emptyDictionary = (): Dictionary => ({ fields: [], words: {}, aliases: {} })

/**
 * Finds what an imported dictionary has to offer: words the dictionary does not have, rows that words it has do not have,
 * and links for words that have no entry or link of their own. Everything is ticked to begin with.
 */
export function planDictionary(existing: Dictionary | undefined, imported: Dictionary): DictionaryChanges {
  const base = existing ?? emptyDictionary()
  const words: DictionaryWordPlan[] = []
  const skipped: string[] = []
  const planned = new Set<string>()

  for (const entry of Object.values(imported.words)) {
    const key = wordKey(entry.word)
    if (planned.has(key)) continue
    planned.add(key)
    if (key in base.aliases && !(key in base.words)) {
      skipped.push(entry.word)
      continue
    }

    const current = base.words[key]
    const known = new Set((current?.translations ?? []).map(rowKey))
    const rows: DictionaryRowPlan[] = []
    for (const row of entry.translations) {
      if (isEmptyRow(row) || known.has(rowKey(row))) continue
      known.add(rowKey(row))
      rows.push({ row, take: true })
    }

    if (!current) words.push({ key, word: entry.word, isNew: true, take: true, rows })
    else if (rows.length > 0) words.push({ key, word: current.word, isNew: false, take: true, rows })
  }

  // A link can only point to a word the dictionary has or gets.
  const newWords = new Set(words.filter((word) => word.isNew).map((word) => word.key))
  const links = Object.entries(imported.aliases).flatMap(([alias, target]): DictionaryLinkPlan[] => {
    const from = wordKey(alias)
    const to = wordKey(target)
    if (from in base.words || from in base.aliases) return []
    return to in base.words || newWords.has(to) ? [{ alias: from, target: to, take: true }] : []
  })

  return { words, links, skipped }
}

/**
 * Adds what is ticked in the changes to the dictionary. Nothing the dictionary has is changed or removed. Custom fields of
 * the file that the dictionary does not have come along, since the new words can have values for them.
 */
export function mergeDictionary(existing: Dictionary | undefined, imported: Dictionary, changes: Pick<DictionaryChanges, 'words' | 'links'>): Dictionary {
  const base = existing ?? emptyDictionary()
  const fields = [...base.fields, ...imported.fields.filter((field) => !base.fields.some((known) => lower(known) === lower(field)))]
  const words = { ...base.words }
  const aliases = { ...base.aliases }
  const entries = new Map(Object.values(imported.words).map((entry): [string, DictWord] => [wordKey(entry.word), entry]))

  // The values of imported custom fields go under the name the dictionary uses for that field.
  const customOf = (custom: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(custom).flatMap(([name, value]): [string, string][] => {
        const field = fields.find((known) => lower(known) === lower(name))
        return field ? [[field, value]] : []
      }),
    )

  for (const plan of changes.words) {
    if (plan.isNew && !plan.take) continue
    // Every added row gets an id of its own.
    const rows = plan.rows.filter((row) => row.take).map(({ row }) => ({ ...row, id: crypto.randomUUID() }))
    const current = words[plan.key]
    if (current) {
      if (rows.length > 0) words[plan.key] = { ...current, translations: [...current.translations, ...rows] }
    } else {
      const entry = entries.get(plan.key)
      if (entry) words[plan.key] = { ...entry, custom: customOf(entry.custom), translations: rows }
    }
  }

  for (const link of changes.links) {
    if (link.take && !(link.alias in words) && !(link.alias in aliases) && link.target in words) aliases[link.alias] = link.target
  }

  return { fields, words, aliases }
}

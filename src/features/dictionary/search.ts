import { createSearch } from '../translation/search'
import { displayWord, type DictWord } from './types'

/**
 * True when the query occurs in the word, the words linked to it, its translations, their examples or its
 * custom field values, using the same matching as the sentence search.
 */
export function entryMatches(entry: DictWord, query: string, aliases: string[] = []): boolean {
  const q = query.trim()
  if (!q) return true
  const text = [
    displayWord(entry),
    ...aliases,
    entry.language,
    ...entry.translations.flatMap((t) => [t.text, t.example]),
    ...Object.values(entry.custom),
  ]
  return text.some(createSearch(q))
}

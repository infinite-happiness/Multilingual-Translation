import type { SentenceItem } from '../../store/useStore'

/**
 * Lowercases text and drops its diacritics, so a search for "a" also finds "ā" and "n" finds "ñ". Only the Unicode
 * combining diacritical marks are dropped, which leaves the vowel signs of Indic scripts intact.
 */
export const searchKey = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * The numbers of the sentences that pass the filters, or null when nothing is filtered. The search text is looked for in the original
 * sentence, its translation and its comment.
 */
export function passingSentences(sentences: SentenceItem[], query: string, commentsOnly: boolean): Set<number> | null {
  const needle = searchKey(query.trim())
  if (!needle && !commentsOnly) return null
  const passing = new Set<number>()
  sentences.forEach(({ original, translation, comment }, i) => {
    if (commentsOnly && !comment?.trim()) return
    if (needle && ![original, translation, comment ?? ''].some((part) => searchKey(part).includes(needle))) return
    passing.add(i + 1)
  })
  return passing
}

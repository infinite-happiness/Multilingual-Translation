import type { SentenceItem } from '../../store/useStore'
import { characterEntries } from '../characterMap/characterMap'

/** Treats the characters and words of the character map as equal */
export const CHARACTER_MAP_SEARCH = true
/** A search for "a" also finds "ā" and "n" finds "ñ" */
export const DIACRITIC_INSENSITIVE_SEARCH = true

const searchEntries = CHARACTER_MAP_SEARCH ? characterEntries : []

const characters = new Map(
  searchEntries.flatMap(({ char, matches }) =>
    typeof matches === 'string' ? Array.from(matches, (match) => [match, char] as const) : [],
  ),
)

/**
 * Lowercases text, replaces the single characters of the character map and drops diacritics. Only the Unicode
 * combining diacritical marks are dropped, which leaves the vowel signs of Indic scripts intact.
 */
export function searchKey(text: string): string {
  const mapped = Array.from(text, (c) => characters.get(c) ?? c).join('')
  const folded = DIACRITIC_INSENSITIVE_SEARCH
    ? mapped.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    : mapped.normalize('NFC')
  return folded.toLowerCase()
}

const escapePattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Limits a pattern to whole words */
const wholeWords = (pattern: string): string => `(?<![\\p{L}\\p{M}\\p{N}])(?:${pattern})(?![\\p{L}\\p{M}\\p{N}])`

const words = new Map(
  searchEntries.flatMap(({ char, matches }) =>
    Array.isArray(matches) ? matches.map((match) => [searchKey(match), searchKey(char)] as const) : [],
  ),
)

// Longest first, so "twenty first" is found before "first"
const wordPattern = words.size
  ? new RegExp(wholeWords([...words.keys()].sort((a, b) => b.length - a.length).map(escapePattern).join('|')), 'gu')
  : null

const abbreviate = (key: string): string =>
  wordPattern ? key.replace(wordPattern, (word) => words.get(word) ?? word) : key

/**
 * A test for whether a text contains the query, either as typed or with words and abbreviations of the character map
 * treated as equal. The latter only matches whole words, so "one" finds "1" but not "10".
 */
export function createSearch(query: string): (text: string) => boolean {
  const needle = searchKey(query.trim())
  const short = abbreviate(needle)
  const shortPattern = short ? new RegExp(wholeWords(escapePattern(short)), 'u') : null
  return (text) => {
    const key = searchKey(text)
    return key.includes(needle) || (shortPattern !== null && shortPattern.test(abbreviate(key)))
  }
}

/**
 * The numbers of the sentences that pass the filters, or null when nothing is filtered. The search text is looked for in the original
 * sentence, its translation and its comment.
 */
export function passingSentences(sentences: SentenceItem[], query: string, commentsOnly: boolean): Set<number> | null {
  const needle = searchKey(query.trim())
  if (!needle && !commentsOnly) return null
  const matches = createSearch(query)
  const passing = new Set<number>()
  sentences.forEach(({ original, translation, comment }, i) => {
    if (commentsOnly && !comment?.trim()) return
    if (needle && ![original, translation, comment ?? ''].some(matches)) return
    passing.add(i + 1)
  })
  return passing
}

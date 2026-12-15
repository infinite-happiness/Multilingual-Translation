import { isEnglishWord } from '../../lib/englishWords'
import { findEntry, type DictWord, type Dictionary } from '../dictionary/types'
import { sameLanguage } from './languages'

const HYPHENS = /[-\u2010\u2011]/
const POSSESSIVE = /['\u2019]s$/i

/** Whether English is one of the source languages, which is when the English rules in this file apply. */
export const hasEnglish = (sources: string[]) => sources.some((source) => sameLanguage(source, 'English'))

/** The word without its English possessive ending ('s or ’s), or the word itself when it has none. */
export function withoutPossessive(word: string): string {
  return word.replace(POSSESSIVE, '') || word
}

/**
 * The word to look up, open or add. An English possessive stands for its base word, unless the dictionary has an entry
 * for the possessive itself.
 */
export function entryWord(dictionary: Dictionary | undefined, word: string, english: boolean): string {
  return english && !findEntry(dictionary, word) ? withoutPossessive(word) : word
}

/** The dictionary entry a word stands for, where an English possessive stands for its base word. */
export function findWordEntry(dictionary: Dictionary | undefined, word: string, english: boolean): DictWord | undefined {
  return findEntry(dictionary, entryWord(dictionary, word, english))
}

/** Whether a word list has the word. A hyphenated word also counts when the list has every one of its parts. */
export function isListed(word: string, has: (word: string) => boolean): boolean {
  // The texts may use a typographic apostrophe where the lists use a plain one.
  const plain = word.replace(/\u2019/g, "'")
  const parts = plain.split(HYPHENS)
  return has(plain) || (parts.length > 1 && parts.every((part) => has(part)))
}

/**
 * Whether the word is English according to the English word list, also when it is hyphenated or has a possessive ending.
 * Null when the list is not loaded (yet), so the caller can keep its default.
 */
export function isEnglishForm(word: string): boolean | null {
  if (isEnglishWord('') === null) return null
  return isListed(withoutPossessive(word), (part) => isEnglishWord(part) === true)
}

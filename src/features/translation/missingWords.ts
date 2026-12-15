import { findEntry, startsCapitalized, wordKey, type Dictionary } from '../dictionary/types'
import { entryWord } from './englishForms'
import { sameLanguage } from './languages'
import { splitWords } from './words'

export interface MissingWord {
  word: string
  /** True when the word has a capital first letter somewhere other than at the start of a sentence. */
  capitalized: boolean
}

export interface WordGroup {
  name: string
  words: MissingWord[]
}

export interface GroupedWords {
  groups: WordGroup[]
  /** The keys of the words that English and Sanskrit share, when both are source languages. */
  common: Set<string>
}

/**
 * The words of the sentences that have no dictionary entry: each word once, alphabetical. When `english` is true, possessives
 * are given as the word itself. Numbers are not words here.
 */
export function missingWords(sentences: string[], dictionary: Dictionary | undefined, english: boolean): MissingWord[] {
  const found = new Map<string, MissingWord>()
  for (const sentence of sentences) {
    splitWords(sentence)
      .filter((piece) => piece.word)
      .forEach(({ text }, position) => {
        if (!/\p{L}/u.test(text) || findEntry(dictionary, text)) return
        const word = entryWord(dictionary, text, english)
        if (findEntry(dictionary, word)) return
        const key = wordKey(word)
        // Every sentence starts with a capital, so the first word says nothing about how the word is written.
        const capitalized = position > 0 && startsCapitalized(text)
        const known = found.get(key)
        if (!known || (capitalized && !known.capitalized)) found.set(key, { word, capitalized })
      })
  }
  return [...found.values()].sort((a, b) => a.word.localeCompare(b.word))
}

/**
 * Sorts the words into one group per source language. Only English has a word list: listed words are English, and all other
 * words are shown under every other source language, since they cannot be told apart. A word that English and Sanskrit share
 * is shown under both. Without English there is nothing to sort by, so all words form a single group.
 */
export function groupWords(
  words: MissingWord[],
  sources: string[],
  isEnglish: (word: string) => boolean,
  isShared: (word: string) => boolean,
): GroupedWords {
  const english = sources.find((source) => sameLanguage(source, 'English'))
  if (!english) return { groups: [{ name: 'All words', words }], common: new Set() }

  const sanskrit = sources.find((source) => sameLanguage(source, 'Sanskrit'))
  const common = new Set(sanskrit ? words.filter((w) => isShared(w.word)).map((w) => wordKey(w.word)) : [])
  const groups = sources.map((name) => ({
    name,
    words: words.filter((w) => {
      if (common.has(wordKey(w.word))) return name === english || name === sanskrit
      return isEnglish(w.word) === (name === english)
    }),
  }))

  // With English as the only source language, the words outside its list need a group of their own.
  if (sources.length === 1) {
    const unlisted = words.filter((w) => !isEnglish(w.word))
    if (unlisted.length > 0) groups.push({ name: 'Not in the word list', words: unlisted })
  }
  return { groups, common }
}

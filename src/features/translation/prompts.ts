import type { SentenceItem, SourceLanguage } from '../../store/useStore'
import { displayWord, wordKey, type DictWord, type Dictionary } from '../dictionary/types'
import { sameLanguage } from './languages'
import { hasEnglish, findWordEntry } from './englishForms'
import { splitWords } from './words'

const SPLIT_PROMPT =
  'Break down this text into a list of sentences, exactly as they are, with the exact same character codes. ' +
  'Create an empty line at the end of each paragraph, so that when copy-pasting into a Google Sheet the empty lines will be empty there too.'

/** The prompt that asks an AI to split the text, followed by the text itself. */
export const splitPromptWithText = (text: string) => `${SPLIT_PROMPT}\n\n${text}`

/** "English", "English and Spanish", "English, Spanish and French". */
const joinNames = (names: string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)

// Whether the sentence prompt lists the dictionary translations of the dictionary words in the sentence. Set to false for the prompt without them.
const INCLUDE_DICTIONARY_WORDS = true

/** The dictionary words of the ticked source languages that are in the sentence, with all their translations, one list per language. Empty when there are none. */
function dictionaryWords(sourceLanguages: SourceLanguage[], dictionary: Dictionary | undefined, sentence: string): string {
  if (!dictionary) return ''
  const english = hasEnglish(sourceLanguages.map((s) => s.name))
  // The entries that stand for a word of the sentence, in the order they first appear, with the linked words of each entry that appear in the sentence.
  const found = new Map<string, { entry: DictWord; linked: Set<string> }>()
  for (const piece of splitWords(sentence)) {
    if (!piece.word) continue
    const entry = findWordEntry(dictionary, piece.text, english)
    if (!entry) continue
    const key = wordKey(entry.word)
    const item = found.get(key) ?? { entry, linked: new Set<string>() }
    // Only a word that is linked to the entry is listed beside it, not the entry's own word or an English possessive.
    const written = wordKey(piece.text)
    if (written !== key && dictionary.aliases[written] === key) item.linked.add(written)
    found.set(key, item)
  }
  const sections = sourceLanguages
    .filter((s) => s.translate)
    .map((source) => {
      const lines = [...found.values()]
        .filter(({ entry }) => sameLanguage(entry.language, source.name))
        .map(({ entry, linked }) => {
          const translations = entry.translations
            .map((t) => t.text.trim())
            .filter(Boolean)
            .map((text, i) => `${i + 1}) ${text}`)
          const word = linked.size ? `${displayWord(entry)} (${[...linked].join(', ')})` : displayWord(entry)
          return translations.length ? `${word}: ${translations.join(', ')}` : ''
        })
        .filter(Boolean)
      return lines.length ? `${source.name}:\n${lines.join('\n')}` : ''
    })
    .filter(Boolean)
  return sections.length ? `Prefer to translate the following words as listed:\n\n${sections.join('\n\n')}` : ''
}

/** The prompt for translating a single sentence, followed by the sentence itself. Only the ticked source languages are mentioned; the words of source languages set to be transliterated are, and otherwise untranslated words keep their exact characters. */
export function sentencePrompt(language: string, sourceLanguages: SourceLanguage[], sentence: string, dictionary?: Dictionary) {
  const names = joinNames(sourceLanguages.filter((s) => s.translate).map((s) => s.name))
  const terms = names ? `${names} terms` : 'terms'
  const onlyList = names ? `Only list ${names} terms.` : 'Only list terms that need translating.'
  const transliterated = joinNames(sourceLanguages.filter((s) => s.transliterate).map((s) => s.name))
  const untranslated = transliterated ? `Make sure untranslated ${transliterated} words are transliterated.` : 'Make sure untranslated words keep their exact characters, and translate Capitalized words as Capitalized.'
  const words = INCLUDE_DICTIONARY_WORDS ? dictionaryWords(sourceLanguages, dictionary, sentence) : ''
  return `Translate this sentence into ${language}, with a table of alternative translations for ambiguous ${terms}. Put your translation as a code block so that it easily can be copied to clipboard. ${untranslated} ${onlyList}${words && `\n\n${words}`}\n\n${sentence}`
}

/** The translated sentences as numbered lines, keeping their sentence numbers; untranslated sentences are left out. */
export function numberedTranslations(sentences: SentenceItem[]): string[] {
  return sentences
    .map(({ translation }, i) => [i + 1, translation.replace(/\s*\n\s*/g, ' ').trim()] as const)
    .filter(([, text]) => text !== '')
    .map(([number, text]) => `${number}. ${text}`)
}

/** The prompt for checking the translation for errors, followed by the numbered sentences. */
export const errorCheckPrompt = (language: string, lines: string[]) =>
  `Find spelling, formatting and grammatical errors in this ${language} text. Only list the sentences that have errors, and keep their numbers.\n\n${lines.join('\n')}`

/** Splits the numbered lines into parts of at most `size` sentences, in order; without a size everything is one part. */
export function splitLines(lines: string[], size: number | null): string[][] {
  const step = size ?? lines.length
  const parts: string[][] = []
  for (let i = 0; i < lines.length; i += step) parts.push(lines.slice(i, i + step))
  return parts
}

/** The sentence numbers a part of numbered lines covers, such as "1 - 25", or just "7" for a part with one sentence. */
export function sentenceRange(part: string[]): string {
  const first = parseInt(part[0])
  const last = parseInt(part[part.length - 1])
  return first === last ? `${first}` : `${first} - ${last}`
}

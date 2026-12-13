import type { SentenceItem, SourceLanguage } from '../../store/useStore'

const SPLIT_PROMPT =
  'Break down this text into a list of sentences, exactly as they are, with the exact same character codes. ' +
  'Create an empty line at the end of each paragraph, so that when copy-pasting into a Google Sheet the empty lines will be empty there too.'

/** The prompt that asks an AI to split the text, followed by the text itself. */
export const splitPromptWithText = (text: string) => `${SPLIT_PROMPT}\n\n${text}`

/** "English", "English and Spanish", "English, Spanish and French". */
const joinNames = (names: string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)

/** The prompt for translating a single sentence, followed by the sentence itself. Only the ticked source languages are mentioned; the words of source languages set to be transliterated are, and otherwise untranslated words keep their exact characters. */
export function sentencePrompt(language: string, sourceLanguages: SourceLanguage[], sentence: string) {
  const names = joinNames(sourceLanguages.filter((s) => s.translate).map((s) => s.name))
  const terms = names ? `${names} terms` : 'terms'
  const onlyList = names ? `Only list ${names} terms.` : 'Only list terms that need translating.'
  const transliterated = joinNames(sourceLanguages.filter((s) => s.transliterate).map((s) => s.name))
  const untranslated = transliterated ? `Make sure untranslated ${transliterated} words are transliterated.` : 'Make sure untranslated words keep their exact characters, and translate Capitalized words as Capitalized.'
  return `Translate this sentence into ${language}, with a table of alternative translations for ambiguous ${terms}. Put your translation as a code block so that it easily can be copied to clipboard. ${untranslated} ${onlyList}\n\n${sentence}`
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

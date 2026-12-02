import { paragraphStarts } from './sentences'

/** A paragraph whose sentences cannot be matched one to one because the original and the translation have different counts. */
export interface ParagraphMismatch {
  /** The paragraph number, starting at 1. */
  paragraph: number
  originalSentences: number
  translationSentences: number
  /** The beginning of the paragraph in the original and in the translation, to find it in both texts. */
  originalStart: string
  translationStart: string
}

export interface TranslationMatch {
  /** The matched sentences by position in the original text (starting at 0), empty for a sentence without a match; none of them is completed. */
  translations: string[]
  /** How many paragraphs of the original got their translation. */
  matched: number
  /** How many paragraphs the pasted translation has. */
  pastedParagraphs: number
  /** Paragraphs of the translation after the last paragraph of the original, which have nothing to match. */
  extraParagraphs: number
  mismatches: ParagraphMismatch[]
}

const beginning = (text: string): string => (text.length > 60 ? `${text.slice(0, 60).trimEnd()}…` : text)

/**
 * Matches a pasted translation to the original paragraphs, starting at the first paragraph so a partial
 * translation fills the top of the text. A paragraph is only matched when the original and the translation
 * have the same number of sentences, since there is no other safe way to tell which sentence is which.
 */
export function matchTranslation(original: string[][], translation: string[][]): TranslationMatch {
  const starts = paragraphStarts(original)
  const translations: TranslationMatch['translations'] = Array<string>(original.flat().length).fill('')
  const mismatches: ParagraphMismatch[] = []
  let matched = 0

  translation.forEach((paragraph, i) => {
    const source = original[i]
    if (!source) return
    if (source.length !== paragraph.length) {
      mismatches.push({
        paragraph: i + 1,
        originalSentences: source.length,
        translationSentences: paragraph.length,
        originalStart: beginning(source[0]),
        translationStart: beginning(paragraph[0]),
      })
      return
    }
    paragraph.forEach((sentence, j) => {
      translations[starts[i] + j] = sentence
    })
    matched += 1
  })

  return { translations, matched, pastedParagraphs: translation.length, extraParagraphs: Math.max(0, translation.length - original.length), mismatches }
}

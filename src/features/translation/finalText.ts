import type { SentenceItem } from '../../store/useStore'
import { originalParagraphs, toParagraphs } from './sentences'

/**
 * The finished translation as paragraphs of normal text: the translated sentences of each paragraph joined with spaces.
 * Sentences without a translation are left out, and so are paragraphs where none is translated.
 */
export function finalParagraphs(sentences: SentenceItem[]): string[] {
  return toParagraphs(sentences)
    .map((paragraph) =>
      paragraph
        .map(({ translation }) => translation.replace(/\s*\n\s*/g, ' ').trim())
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
}

/** The original text of every sentence as normal text, with an empty line between the paragraphs. */
export const originalText = (sentences: SentenceItem[]): string =>
  originalParagraphs(sentences)
    .map((paragraph) => paragraph.join(' '))
    .join('\n\n')

/** A translated sentence of the final text, with what is needed to show and edit it. */
export interface FinalSentenceData {
  /** Position of the sentence in the sentence list, starting at 0. */
  index: number
  translation: string
  original: string
  comment: string
  completed: boolean
}

/**
 * The translated sentences of each paragraph, in the same selection as finalParagraphs: sentences without a translation
 * are left out, and so are paragraphs where none is translated.
 */
export function finalSentences(sentences: SentenceItem[]): FinalSentenceData[][] {
  let index = 0
  return toParagraphs(sentences)
    .map((paragraph) =>
      paragraph
        // The position is counted for every sentence, translated or not, so it matches the sentence list.
        .map(({ original, translation, comment, completed }) => ({
          index: index++,
          translation: translation.replace(/\s*\n\s*/g, ' ').trim(),
          original,
          comment: comment ?? '',
          completed,
        }))
        .filter(({ translation }) => translation),
    )
    .filter((paragraph) => paragraph.length > 0)
}

import type { SentenceItem } from '../../store/useStore'
import { toParagraphs } from './sentences'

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

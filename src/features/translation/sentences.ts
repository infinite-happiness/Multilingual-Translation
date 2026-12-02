import type { SentenceItem } from '../../store/useStore'

// ss-standard enables the locale's abbreviation rules (e.g. "Dr." does not end a sentence).
const segmenter = new Intl.Segmenter('en-u-ss-standard', { granularity: 'sentence' })

/**
 * Splits text into paragraphs of sentences. Every line break (single or repeated) ends a paragraph, and
 * the sentences keep the exact characters that were pasted; only whitespace around them is dropped.
 */
export function splitParagraphs(text: string): string[][] {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((paragraph) =>
      [...segmenter.segment(paragraph)]
        .map((part) => part.segment.trim())
        .filter(Boolean),
    )
}

/** A sentence list for paragraphs of sentences, where no sentence has a translation yet. */
export const sentenceList = (paragraphs: string[][]): SentenceItem[] =>
  paragraphs.flatMap((paragraph) =>
    paragraph.map((original, i) => ({ original, translation: '', completed: false, paragraphEnd: i === paragraph.length - 1 })),
  )

/** Splits text into sentences without translations. */
export const sentencesFromText = (text: string): SentenceItem[] => sentenceList(splitParagraphs(text))

/** Reads a sentence text (one sentence per line, empty lines between paragraphs) back into paragraphs; this is how saves before version 13 hold their sentences. */
export function parseSentences(list: string): string[][] {
  return list
    .split(/\n\s*\n/)
    .map((block) => block.split('\n').filter((line) => line.trim()))
    .filter((paragraph) => paragraph.length > 0)
}

/** Groups the sentences into paragraphs, in order. Sentences after the last paragraph end form a paragraph of their own. */
export function toParagraphs(sentences: SentenceItem[]): SentenceItem[][] {
  const paragraphs: SentenceItem[][] = []
  let current: SentenceItem[] = []
  for (const sentence of sentences) {
    current.push(sentence)
    if (sentence.paragraphEnd) {
      paragraphs.push(current)
      current = []
    }
  }
  if (current.length > 0) paragraphs.push(current)
  return paragraphs
}

/** The original sentences of each paragraph. */
export const originalParagraphs = (sentences: SentenceItem[]): string[][] =>
  toParagraphs(sentences).map((paragraph) => paragraph.map(({ original }) => original))

/** For each paragraph, how many sentences come before it, since the sentence numbering continues across paragraphs. */
export function paragraphStarts(paragraphs: unknown[][]): number[] {
  let before = 0
  return paragraphs.map((paragraph) => {
    const start = before
    before += paragraph.length
    return start
  })
}

/**
 * Removes the sentence at `index` (starting at 0). When it ended its paragraph, the sentence before it ends the paragraph
 * instead, unless that sentence already ended the previous paragraph, which means the removed sentence was a paragraph on its own.
 */
export function removeSentence(sentences: SentenceItem[], index: number): SentenceItem[] {
  const remaining = sentences.filter((_, i) => i !== index)
  if (sentences[index]?.paragraphEnd && index > 0 && !sentences[index - 1].paragraphEnd) {
    remaining[index - 1] = { ...remaining[index - 1], paragraphEnd: true }
  }
  return remaining
}

/**
 * The number (starting at 1) of the sentence to work on next: the first one without any translation text, and once every
 * sentence has text, the first one that is not completed yet. Undefined when every sentence is completed.
 */
export function nextSentenceToTranslate(sentences: SentenceItem[]): number | undefined {
  const withoutText = sentences.findIndex((sentence) => !sentence.translation.trim())
  const index = withoutText !== -1 ? withoutText : sentences.findIndex((sentence) => !sentence.completed)
  return index === -1 ? undefined : index + 1
}

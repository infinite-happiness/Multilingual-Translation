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
 * Replaces the original of the sentence at `index` (starting at 0) in the pasted text. The sentences are exact pieces of the text, in order,
 * so each one is searched for from the end of the previous match, which finds the right place even when a sentence occurs more than once.
 * Returns the text unchanged when a sentence cannot be found, which happens when the text no longer matches the sentences.
 */
export function replaceSentenceInText(text: string, sentences: SentenceItem[], index: number, original: string): string {
  if (!sentences[index]) return text
  let position = 0
  for (let i = 0; i < index; i++) {
    const found = text.indexOf(sentences[i].original, position)
    if (found === -1) return text
    position = found + sentences[i].original.length
  }
  const found = text.indexOf(sentences[index].original, position)
  if (found === -1) return text
  return text.slice(0, found) + original + text.slice(found + sentences[index].original.length)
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

/** Where a new sentence goes, relative to the sentence it is added at. */
export type AddWhere = 'sentence-before' | 'sentence-after' | 'paragraph-before' | 'paragraph-after'

/**
 * Adds an empty sentence next to the sentence at `index` (starting at 0). A sentence is added within the paragraph of that sentence, and a paragraph is
 * added as a new paragraph of its own that holds just the new sentence, which splits the paragraph of that sentence when it lies in the middle of it.
 * The sentences that only get another paragraph end are new objects, the others are the same objects as before.
 */
export function insertSentence(sentences: SentenceItem[], index: number, where: AddWhere): SentenceItem[] {
  const current = sentences[index]
  if (!current) return sentences
  const added: SentenceItem = { original: '', translation: '', completed: false, paragraphEnd: false }
  const result = [...sentences]
  switch (where) {
    case 'sentence-before':
      result.splice(index, 0, added)
      break
    case 'sentence-after':
      // The new sentence takes over the end of the paragraph, if the sentence before it had it.
      added.paragraphEnd = current.paragraphEnd
      if (current.paragraphEnd) result[index] = { ...current, paragraphEnd: false }
      result.splice(index + 1, 0, added)
      break
    case 'paragraph-before':
      // The sentence before ends its paragraph, unless it already did.
      added.paragraphEnd = true
      if (index > 0 && !sentences[index - 1].paragraphEnd) result[index - 1] = { ...sentences[index - 1], paragraphEnd: true }
      result.splice(index, 0, added)
      break
    case 'paragraph-after':
      added.paragraphEnd = true
      if (!current.paragraphEnd) result[index] = { ...current, paragraphEnd: true }
      result.splice(index + 1, 0, added)
      break
  }
  return result
}

/**
 * The pasted text that belongs to the sentences: the sentences of a paragraph are separated by a space and the paragraphs by a line break.
 * A sentence without text is left out, so it is not in the text until it has some.
 */
export const textFromSentences = (sentences: SentenceItem[]): string =>
  toParagraphs(sentences)
    .map((paragraph) => paragraph.map(({ original }) => original).filter(Boolean).join(' '))
    .filter(Boolean)
    .join('\n')

/**
 * The number (starting at 1) of the sentence to work on next: the first one without any translation text, and once every
 * sentence has text, the first one that is not completed yet. Undefined when every sentence is completed.
 */
export function nextSentenceToTranslate(sentences: SentenceItem[]): number | undefined {
  const withoutText = sentences.findIndex((sentence) => !sentence.translation.trim())
  const index = withoutText !== -1 ? withoutText : sentences.findIndex((sentence) => !sentence.completed)
  return index === -1 ? undefined : index + 1
}

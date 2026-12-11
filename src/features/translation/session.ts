import type { SentenceItem } from '../../store/useStore'
import { toParagraphs } from './sentences'

// What has been translated since the page was loaded. It is kept in memory only and never saved.

/** The values of a sentence from before it was first changed. */
type Baseline = Pick<SentenceItem, 'translation' | 'completed'>

// Keyed by the sentence object, so a baseline stays with its sentence when others are removed and with its translation when another one is opened.
const baselines = new WeakMap<SentenceItem, Baseline>()

/** Hands the baseline of a sentence over to the object that replaces it, taking one from the sentence if it has none yet. */
export function carryBaseline(previous: SentenceItem, next: SentenceItem) {
  baselines.set(next, baselines.get(previous) ?? { translation: previous.translation, completed: previous.completed })
}

type Change = 'translated' | 'changed' | null

// A sentence counts only while it is completed. A changed sentence that gets its earlier translation back no longer counts.
function sentenceChange(sentence: SentenceItem): Change {
  const before = baselines.get(sentence)
  if (!before || !sentence.completed) return null
  if (!before.completed) return 'translated'
  return before.translation.trim() === sentence.translation.trim() ? null : 'changed'
}

// A paragraph is translated in this session when all of its sentences are completed now and were not all completed before.
const paragraphTranslated = (paragraph: SentenceItem[]) =>
  paragraph.every((sentence) => sentence.completed) && !paragraph.every((sentence) => (baselines.get(sentence) ?? sentence).completed)

/** The session counts of the sentences and paragraphs of a translation. */
export function sessionCounts(sentences: SentenceItem[]) {
  const changes = sentences.map(sentenceChange)
  return {
    translatedSentences: changes.filter((change) => change === 'translated').length,
    changedSentences: changes.filter((change) => change === 'changed').length,
    translatedParagraphs: toParagraphs(sentences).filter(paragraphTranslated).length,
  }
}

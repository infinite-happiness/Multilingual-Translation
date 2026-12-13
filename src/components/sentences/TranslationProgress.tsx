import { useStore } from '../../store/useStore'
import { sessionCounts } from '../../features/translation/session'
import { plural } from '../../lib/plural'

/**
 * The session counts and the completed percentage of the open translation. With the `number` of a sentence,
 * its position among all sentences is shown above the percentage.
 */
export function TranslationProgress({ number }: { number?: number }) {
  const list = useStore((s) => s.draft.sentences)
  const { translatedSentences, changedSentences, translatedParagraphs } = sessionCounts(list)
  const completed = list.filter((sentence) => sentence.completed).length
  // Rounded down, so 100% is only shown when every sentence is completed.
  const percent = list.length ? Math.floor((completed / list.length) * 100) : 0

  return (
    <div className="space-y-4 text-xs leading-4 tabular-nums text-(--muted)">
      <div>
        <p>This session:</p>
        <p>{plural(translatedSentences, 'sentence', 'sentences')} translated</p>
        <p>{plural(changedSentences, 'sentence', 'sentences')} changed</p>
        <p>{plural(translatedParagraphs, 'paragraph', 'paragraphs')} translated</p>
      </div>
      <div>
        {number !== undefined && (
          <>
            <p>
              sentence {number}/{list.length}
            </p>
            <p>
              {list.length - number} sentences left
            </p>
          </>
        )}
        <p>{percent}% completed</p>
      </div>
    </div>
  )
}

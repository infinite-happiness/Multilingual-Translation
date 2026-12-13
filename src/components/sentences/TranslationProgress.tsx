import { useStore } from '../../store/useStore'
import { sessionCounts } from '../../features/translation/session'
import { timedSentences, useSessionTime } from '../../features/translation/sessionClock'
import { plural } from '../../lib/plural'

// Hours are left out below one hour: 42m, 1h02m.
function formatTime(milliseconds: number) {
  const minutes = Math.floor(milliseconds / 60_000)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h${String(minutes % 60).padStart(2, '0')}m` : `${minutes}m`
}

interface Props {
  /** Position of a sentence among all sentences, shown above the percentage together with how many are left. */
  number?: number
  /** Whether to also show how many of the sentences are completed. */
  showCompleted?: boolean
}

/** The session time and counts, and the completed percentage of the open translation. */
export function TranslationProgress({ number, showCompleted }: Props) {
  const list = useStore((s) => s.draft.sentences)
  const { translatedSentences, changedSentences, translatedParagraphs } = sessionCounts(list)
  const completed = list.filter((sentence) => sentence.completed).length
  const id = useStore((s) => s.draft.id)
  const time = useSessionTime(id)
  // At least one minute is counted, so the first sentence of a session does not give a huge rate.
  const perHour = Math.round((timedSentences(id, translatedSentences) * 3_600_000) / Math.max(time, 60_000))
  // Rounded down, so 100% is only shown when every sentence is completed.
  const percent = list.length ? Math.floor((completed / list.length) * 100) : 0

  return (
    <div className="space-y-4 text-xs leading-4 tabular-nums text-(--muted)">
      <div>
        <p>This session: {formatTime(time)}</p>
        {translatedSentences > 0 && <p>{plural(translatedSentences, 'sentence', 'sentences')} translated</p>}
        {perHour > 0 && <p>{plural(perHour, 'sentence', 'sentences')} per hour</p>}
        {changedSentences > 0 && <p>{plural(changedSentences, 'sentence', 'sentences')} changed</p>}
        {translatedParagraphs > 0 && <p>{plural(translatedParagraphs, 'paragraph', 'paragraphs')} translated</p>}
      </div>
      <div>
        {number !== undefined && (
          <>
            <p>
              sentence {number}/{list.length}
            </p>
            <p>
              {list.length - completed} sentences left
            </p>
          </>
        )}
        {showCompleted && (
          <p>
            {completed} of {plural(list.length, 'sentence', 'sentences')} completed
          </p>
        )}
        <p>{percent}% completed</p>
      </div>
    </div>
  )
}

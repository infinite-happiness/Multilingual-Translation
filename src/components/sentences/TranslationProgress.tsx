import { useStore } from '../../store/useStore'
import { sessionCounts } from '../../features/translation/session'
import { restartSession, timedSentences, useSessionStarted, useSessionTime } from '../../features/translation/sessionClock'
import { plural } from '../../lib/plural'

// Hours are left out below one hour: 42m, 1h 02m.
function formatTime(milliseconds: number) {
  const minutes = Math.floor(milliseconds / 60_000)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${String(minutes % 60).padStart(2, '0')}m` : `${minutes}m`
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
  const started = useSessionStarted(id)
  const timed = timedSentences(id, translatedSentences)
  // At least one minute is counted, so the first sentence of a session does not give a huge rate.
  const rateTime = Math.max(time, 60_000)
  const perHour = Math.round((timed * 3_600_000) / rateTime)
  // The estimates use the unrounded rate and are only shown together with it.
  const estimate = (sentences: number) => formatTime((sentences * rateTime) / timed)
  // Rounded down, so 100% is only shown when every sentence is completed.
  const percent = list.length ? Math.floor((completed / list.length) * 100) : 0

  return (
    <div className="space-y-4 text-xs leading-4 tabular-nums text-(--muted)">
      <div>
        <p>
          This session: {formatTime(time)}
          {started && (
            <button type="button" onClick={restartSession} className="ml-2 cursor-pointer hover:underline">
              restart timer
            </button>
          )}
        </p>
        {perHour > 0 && (
          <>
            <p>{plural(perHour, 'sentence', 'sentences')} per hour</p>
            <p>Estimated time left: {estimate(list.length - completed)}</p>
            <p>Estimated total time: {estimate(list.length)}</p>
          </>
        )}
      </div>
      {(translatedSentences > 0 || changedSentences > 0 || translatedParagraphs > 0) && (
        <div>
          {translatedSentences > 0 && <p>{plural(translatedSentences, 'sentence', 'sentences')} translated</p>}
          {translatedParagraphs > 0 && <p>{plural(translatedParagraphs, 'paragraph', 'paragraphs')} translated</p>}
          {changedSentences > 0 && <p>{plural(changedSentences, 'sentence', 'sentences')} changed</p>}
        </div>
      )}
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

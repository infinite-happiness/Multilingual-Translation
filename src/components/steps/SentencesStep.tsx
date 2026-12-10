import { useState } from 'react'
import { useStore } from '../../store/useStore'
import { nextSentenceToTranslate, originalParagraphs, paragraphStarts } from '../../features/translation/sentences'
import { useCopy } from '../../lib/useCopy'
import { focusTranslation, scrollIntoView } from '../../lib/scroll'
import { isRevisit } from '../../lib/viewState'
import { Paragraph } from '../sentences/Paragraph'
import { Sentence } from '../sentences/Sentence'
import { ConfirmDialog } from '../ConfirmDialog'
import { CheckIcon } from './BarIcons'
import { BarButton, StepActions } from './StepBar'

export function SentencesStep() {
  const { draft, confirmSentences, deleteSentence } = useStore()
  const { copy, label } = useCopy<'sentences'>()

  const paragraphs = originalParagraphs(draft.sentences)
  const starts = paragraphStarts(paragraphs)
  const count = draft.sentences.length

  // Position of the sentence the removal dialog is open for, if any.
  const [removing, setRemoving] = useState<number | null>(null)
  const removingSentence = removing !== null ? draft.sentences[removing] : undefined
  const removingHasTranslation = !!removingSentence?.translation.trim()
  const remove = () => {
    if (removing !== null) deleteSentence(removing)
    setRemoving(null)
  }

  // Finishing the step opens the translation step. When that has not been shown before, go where "Continue translating" would go once it is rendered.
  const finish = () => {
    confirmSentences()
    requestAnimationFrame(() => {
      if (isRevisit()) return
      const next = nextSentenceToTranslate(draft.sentences)
      if (next) {
        focusTranslation(next)
        return
      }
      // Every sentence is already completed: show the top of the translation step instead.
      const card = document.getElementById('translate-step')?.closest('section')
      if (card) scrollIntoView(card, 'start')
    })
  }

  return (
    <div className="space-y-4">
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        This step is for checking that the text was split correctly. Each sentence should have its own number.
      </p>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        {count} {count === 1 ? 'sentence' : 'sentences'} in {paragraphs.length}{' '}
        {paragraphs.length === 1 ? 'paragraph' : 'paragraphs'}.
      </p>

      {/* Shown in the sticky bar of the step card, next to its navigation buttons. */}
      <StepActions main={<BarButton variant="primary" label="Done - Sentences look correct" icon={<CheckIcon />} onClick={finish} />}>
        {/*
        <button
          type="button"
          onClick={() => copy('sentences', draft.sentences)}
          className="rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)"
        >
          {label('sentences', 'Copy for Google Sheet')}
        </button>
        */}
      </StepActions>

      <div>
        {paragraphs.map((paragraph, i) => (
          <Paragraph key={i} index={i + 1} total={paragraphs.length} firstSentence={starts[i] + 1} sentenceCount={paragraph.length} totalSentences={count}>
            {paragraph.map((sentence, j) => (
              <li key={j}>
                <Sentence number={starts[i] + j + 1} text={sentence} onDelete={count > 1 ? () => setRemoving(starts[i] + j) : undefined} />
              </li>
            ))}
          </Paragraph>
        ))}
      </div>
      <button type="button" onClick={finish} className="rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink)">
        Done - Sentences look correct
      </button>
      <ConfirmDialog open={removing !== null} title="Remove this sentence?" confirmLabel="Remove" onConfirm={remove} onClose={() => setRemoving(null)}>
        <p>Are you sure you want to remove this sentence?</p>
        <p className="rounded-md bg-(--bg) px-3 py-2 text-(--text)">{removingSentence?.original}</p>
        {removingHasTranslation && <p>Its translation will be removed too.</p>}
      </ConfirmDialog>
    </div>
  )
}

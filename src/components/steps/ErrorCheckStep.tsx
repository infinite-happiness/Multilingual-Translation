import { useState } from 'react'
import { useStore } from '../../store/useStore'
import { errorCheckPrompt, numberedTranslations, sentenceRange, splitLines } from '../../features/translation/prompts'
import { useCopy } from '../../lib/useCopy'
import { useStepState } from '../../lib/viewState'
import { focusOpenStep } from '../../lib/scroll'
import { NoLanguageDialog } from '../NoLanguageDialog'
import { CheckIcon } from './BarIcons'
import { BarButton, StepActions } from './StepBar'
import { BackupStepButton } from './BackupStepButton'

/** How many sentences one prompt can hold; null means all of them in a single prompt. */
const SIZES: (number | null)[] = [10, 25, 50, 100, null]

export function ErrorCheckStep() {
  const { draft, confirmErrors } = useStore()
  const { copy, label } = useCopy<string>()
  const [size, setSize] = useStepState<number | null>('size', 50)
  // Numbers of the sentences whose prompt has been copied.
  const [copied, setCopied] = useStepState('copied', new Set<number>())
  // Whether the dialog that says no language is chosen is shown.
  const [noLanguage, setNoLanguage] = useState(false)
  const lines = numberedTranslations(draft.sentences)
  const parts = splitLines(lines, size)

  // A button has an orange border as long as one of its sentences has not been copied.
  const isPending = (part: string[]) => part.some((line) => !copied.has(parseInt(line)))
  const copyPart = async (key: string, part: string[]) => {
    if (!draft.language) {
      setNoLanguage(true)
      return
    }
    if (await copy(key, errorCheckPrompt(draft.language, part))) setCopied((numbers) => new Set([...numbers, ...part.map((line) => parseInt(line))]))
  }

  const done = () => {
    confirmErrors()
    focusOpenStep()
  }

  return (
    <div className="space-y-4">
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        You can now let AI find errors in your translation.
      </p>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Copy the prompt below and paste it to an AI. Since there may be a limit to how much text your AI accepts, you can split it up with the buttons below.
      </p>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        {lines.length} translated {lines.length === 1 ? 'sentence' : 'sentences'} will be included, in {parts.length} {parts.length === 1 ? 'prompt' : 'prompts'}.
      </p>
      <div role="group" aria-label="Sentences per prompt" className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-(--muted)">Sentences per prompt:</span>
        {SIZES.map((option) => (
          <button
            key={option ?? 'all'}
            type="button"
            aria-pressed={size === option}
            onClick={() => setSize(option)}
            className={`rounded-md border px-3 py-1.5 text-sm ${size === option ? 'border-(--accent) text-(--accent)' : 'border-(--line) hover:border-(--muted)'}`}
          >
            {option ?? 'All'}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {parts.length === 0 ? (
          <button type="button" disabled className="rounded-md border border-(--line) px-4 py-2 text-sm disabled:opacity-40">
            Copy prompt with translation
          </button>
        ) : (
          parts.map((part, i) => (
            <button
              key={i}
              type="button"
              onClick={() => copyPart(`part-${i}`, part)}
              className={`rounded-md border px-4 py-2 text-sm ${isPending(part) ? 'border-(--tone-orange)' : 'border-(--line) hover:border-(--muted)'}`}
            >
              {label(`part-${i}`, `Copy ${part.length === 1 ? 'sentence' : 'sentences'} ${sentenceRange(part)}`)}
            </button>
          ))
        )}
      </div>
      <BackupStepButton />
      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={done} />} />
      <NoLanguageDialog open={noLanguage} onClose={() => setNoLanguage(false)} />
    </div>
  )
}

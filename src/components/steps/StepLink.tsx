import type { ReactNode } from 'react'
import type { StepKey } from '../../features/translation/steps'
import { focusOpenStep } from '../../lib/scroll'
import { useStore } from '../../store/useStore'

interface Props {
  /** The step that opens when the link is clicked. */
  step: StepKey
  children: ReactNode
}

/** Text inside a sentence that opens another step when clicked, leaving the current step as it is. */
export function StepLink({ step, children }: Props) {
  const openStep = useStore((s) => s.openStep)

  const open = () => {
    openStep(step)
    focusOpenStep()
  }

  return (
    <button type="button" onClick={open} className="cursor-pointer underline hover:text-(--accent)">
      {children}
    </button>
  )
}

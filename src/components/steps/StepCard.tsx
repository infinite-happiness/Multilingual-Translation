import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { StepKey } from '../../features/translation/steps'
import { useScrollEdges } from '../../lib/useScrollEdges'
import { ScrollArrows } from '../ScrollArrows'
import { ChevronsUpDownIcon } from './BarIcons'
import { StatusBadge, type StepStatus } from './StatusBadge'
import { StepBarSlot, useStepBarSlots } from './StepBar'
import { StepChooser, type ChooserStep } from './StepChooser'
import { StepSaveButton } from './StepSaveButton'

interface Props {
  /** Which step the card is, so the overview can tell it apart from the others. */
  stepKey: StepKey
  n: number
  title: string
  status: StepStatus
  /** Every step, for the overview. */
  steps: ChooserStep[]
  /** Called when the overview picks another step. */
  onSwitch: (to: StepKey) => void
  /** Called right before the page jumps to the top or to the bottom of the step, so the browser history can keep the position the jump started from. */
  onJump: (toTop: boolean) => void
  /** The element above the scrolling area that the bar of the step is shown in; null until it has rendered. */
  barHost: HTMLElement | null
  children?: ReactNode
}

/** The step being worked on, with its bar at the top of the page. */
export function StepCard({ stepKey, n, title, status, steps, onSwitch, onJump, barHost, children }: Props) {
  const card = useRef<HTMLElement>(null)
  // Where a step can put its own buttons in the bar (see StepActions).
  const [mainSlot, setMainSlot] = useState<HTMLElement | null>(null)
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const slots = useStepBarSlots(mainSlot, slot)
  // Whether part of the step is above or below the visible part, which shows the arrows.
  const edges = useScrollEdges(card)
  // The Translation step has a search field in the bar, which takes all the room the title leaves.
  const wide = stepKey === 'translate'
  // The button the overview hangs from while it is open, which is null while it is closed.
  const [overview, setOverview] = useState<HTMLElement | null>(null)

  // The overview hangs from the button that was clicked: the title on large screens, an icon on small ones.
  const toggleOverview = (e: MouseEvent<HTMLElement>) => {
    const button = e.currentTarget
    setOverview((current) => (current ? null : button))
  }
  // Choosing another step shows that one; choosing this step only closes the overview.
  const choose = (key: StepKey) => {
    setOverview(null)
    if (key !== stepKey) onSwitch(key)
  }

  // On small screens the bar is one scrolling row of icons next to the menu button; on large screens it has the title of the step
  // on the left and the buttons in the middle.
  const bar = (
    <div className="flex items-center gap-2 border-b border-(--line) bg-(--surface) md:min-h-16 md:justify-center md:px-8 md:py-3 max-md:h-12 max-md:overflow-x-auto max-md:px-2">
      <button
        type="button"
        onClick={toggleOverview}
        aria-expanded={overview !== null}
        title="Overview of all steps"
        className={`flex min-w-0 items-center gap-3 text-left max-md:hidden ${wide ? '' : 'flex-1'}`}
      >
        <StatusBadge n={n} status={status} />
        <span className="truncate font-medium">{title}</span>
        <span className="shrink-0 text-(--muted)">
          <ChevronsUpDownIcon />
        </span>
      </button>
      {/* On small screens the title is not shown, so an icon button opens the overview. */}
      <button
        type="button"
        onClick={toggleOverview}
        aria-expanded={overview !== null}
        aria-label="Overview of all steps"
        title="Overview of all steps"
        className="grid size-9 shrink-0 place-items-center rounded-md border border-(--line) hover:border-(--muted) md:hidden"
      >
        <ChevronsUpDownIcon />
      </button>
      {/* On small screens the group disappears (`contents`), so its buttons are items of the scrolling row themselves. */}
      <div className={`flex min-w-0 flex-wrap items-center gap-2 max-md:contents ${wide ? 'flex-1' : 'justify-center'}`}>
        <div ref={setMainSlot} className="contents" />
        {/* Only on small screens, where the sidebar with its own save button is hidden. */}
        <div className="contents md:hidden">
          <StepSaveButton />
        </div>
        <div ref={setSlot} className="contents" />
      </div>
      {/* Balances the title, so the buttons stay in the middle of the bar. */}
      {!wide && <div aria-hidden className="flex-1 max-md:hidden" />}
    </div>
  )

  return (
    <section ref={card} data-step-open aria-label={title} className="rounded-lg border border-(--line) bg-(--surface) px-4 py-4">
      {barHost && createPortal(bar, barHost)}
      {overview && <StepChooser steps={steps} current={stepKey} anchor={overview} onPick={choose} onClose={() => setOverview(null)} />}
      <StepBarSlot.Provider value={slots}>{children}</StepBarSlot.Provider>
      <ScrollArrows above={edges.above} below={edges.below} onJump={onJump} />
    </section>
  )
}

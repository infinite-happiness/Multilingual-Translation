import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { StepKey } from '../../features/translation/steps'
import { StatusBadge, type StepStatus } from './StatusBadge'

/** A step as listed in the chooser. */
export interface ChooserStep {
  key: StepKey
  n: number
  title: string
  status: StepStatus
}

interface Props {
  steps: ChooserStep[]
  /** The step whose bar the chooser was opened from; it is marked in the list. */
  current: StepKey
  /** The button the chooser hangs from. Clicks on it are left to the button itself, so that it can close the chooser again. */
  anchor: HTMLElement
  onPick: (key: StepKey) => void
  onClose: () => void
}

/** Width of the panel in pixels (Tailwind's w-72), needed to keep it inside the window. */
const PANEL_WIDTH = 288
/** Space in pixels kept between the panel and the edge of the window. */
const EDGE = 8
/** Space in pixels between the anchor button and the panel. */
const GAP = 4

/** Where the panel goes: right under its button, moved sideways where it would stick out of the window. */
function placeBelow(anchor: HTMLElement) {
  const box = anchor.getBoundingClientRect()
  return { top: box.bottom + GAP, left: Math.max(EDGE, Math.min(box.left, window.innerWidth - PANEL_WIDTH - EDGE)) }
}

/** Why a step can't be chosen yet, shown as the tooltip of its greyed out entry. */
const lockedReason = (status: StepStatus) => (status === 'unbuilt' ? 'Not built yet' : 'Finish the earlier steps first')

/**
 * A list of all steps that hangs from a button in the sticky bar of a step card. It is rendered in the document body and fixed to the
 * window, because the bar scrolls sideways on small screens and the step's frame clips what sticks out of it. Being fixed, it does not
 * follow the page, so it closes when the page scrolls or the window is resized.
 */
export function StepChooser({ steps, current, anchor, onPick, onClose }: Props) {
  const panel = useRef<HTMLElement>(null)
  const currentItem = useRef<HTMLButtonElement>(null)
  const [position] = useState(() => placeBelow(anchor))

  // Starts the keyboard on the current step.
  useEffect(() => {
    currentItem.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const outside = (target: EventTarget | null) => !panel.current?.contains(target as Node) && !anchor.contains(target as Node)
    const onPointerDown = (e: PointerEvent) => {
      if (outside(e.target)) onClose()
    }
    // Moving the keyboard focus out of the panel, for example with Tab, ends the choice too.
    const onFocusIn = (e: FocusEvent) => {
      if (outside(e.target)) onClose()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      onClose()
      anchor.focus()
    }
    // Scroll events do not bubble, so they are caught on the way down; the list inside the panel may scroll without closing it.
    const onScroll = (e: Event) => {
      if (!panel.current?.contains(e.target as Node)) onClose()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onClose)
    }
  }, [anchor, onClose])

  return createPortal(
    <nav
      ref={panel}
      aria-label="Steps"
      style={position}
      className="fixed z-40 max-h-[min(24rem,calc(100vh-6rem))] w-72 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-(--line) bg-(--surface) p-1 text-(--text) shadow-lg"
    >
      <ul>
        {steps.map((step) => {
          const locked = step.status === 'locked' || step.status === 'unbuilt'
          const isCurrent = step.key === current
          return (
            <li key={step.key}>
              {/* aria-disabled instead of disabled keeps a greyed out entry focusable, so clicking it does not move the focus out of the panel. */}
              <button
                ref={isCurrent ? currentItem : undefined}
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                aria-disabled={locked}
                title={locked ? lockedReason(step.status) : undefined}
                onClick={() => {
                  if (!locked) onPick(step.key)
                }}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-(--accent) ${
                  locked ? 'cursor-default text-(--muted) opacity-60' : 'hover:bg-(--line)/40'
                } ${isCurrent ? 'bg-(--line)/40 font-medium' : ''}`}
              >
                <StatusBadge n={step.n} status={step.status} />
                <span className="truncate">{step.title}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>,
    document.body,
  )
}

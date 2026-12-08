import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { StepKey } from '../../features/translation/steps'
import { StatusBadge, type StepStatus } from './StatusBadge'

/** A step as listed in the overview. */
export interface ChooserStep {
  key: StepKey
  n: number
  title: string
  status: StepStatus
  /** What has been filled in for the step. */
  summary?: string
  /** Shown after the summary. The summary keeps its full text and this is what gets truncated. */
  detail?: string
}

interface Props {
  steps: ChooserStep[]
  /** The step being shown; it is marked in the list. */
  current: StepKey
  /** The button the overview hangs from. Clicks on it are left to the button itself, so that it can close the overview again. */
  anchor: HTMLElement
  onPick: (key: StepKey) => void
  onClose: () => void
}

/** Space in pixels kept between the panel and the edge of the window. */
const EDGE = 8
/** Space in pixels between the anchor button and the panel. */
const GAP = 4

/** Why a step can't be chosen yet, shown on its greyed out entry. */
const lockedReason = (status: StepStatus) => (status === 'unbuilt' ? 'Not built yet' : 'Finish the earlier steps first')

/**
 * The overview of all steps, which hangs from a button in the bar of the current step. The panel is as wide as its content needs, up to
 * a limit that keeps it readable on very wide screens. It is rendered in the document body and fixed to the window, because the bar
 * scrolls sideways on small screens. Being fixed, it does not follow the page, so it closes when the page scrolls or the window is resized.
 */
export function StepChooser({ steps, current, anchor, onPick, onClose }: Props) {
  const panel = useRef<HTMLElement>(null)
  const currentItem = useRef<HTMLButtonElement>(null)

  // Places the panel right under its button, moved sideways where it would stick out of the window. Its width is only known once rendered.
  useLayoutEffect(() => {
    const el = panel.current
    if (!el) return
    const box = anchor.getBoundingClientRect()
    el.style.top = `${box.bottom + GAP}px`
    el.style.left = `${Math.max(EDGE, Math.min(box.left, window.innerWidth - el.offsetWidth - EDGE))}px`
  }, [anchor])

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
      className="fixed z-40 max-h-[calc(100vh-5rem)] w-max max-w-[min(72rem,calc(100vw-1rem))] overflow-y-auto rounded-lg border border-(--line) bg-(--bg) p-3 text-(--text) shadow-lg max-md:w-[calc(100vw-1rem)]"
    >
      <ul className="space-y-3">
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
                onClick={() => {
                  if (!locked) onPick(step.key)
                }}
                className={`flex w-full items-center gap-3 rounded-lg border bg-(--surface) px-4 py-3 text-left outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-(--accent) ${
                  isCurrent ? 'border-(--accent)' : 'border-(--line)'
                } ${locked ? 'cursor-default' : 'hover:border-(--muted)'}`}
              >
                <StatusBadge n={step.n} status={step.status} />
                <span className={`font-medium ${locked ? 'text-(--muted)' : ''}`}>{step.title}</span>
                {step.summary && (
                  <span className={`ml-2 min-w-0 text-sm text-(--muted) ${step.detail ? 'max-w-full shrink-0' : 'flex-1 truncate'}`}>{step.summary}</span>
                )}
                {step.detail && <span className="ml-2 min-w-0 flex-1 truncate text-sm text-(--muted)">{step.detail}</span>}
                {locked ? (
                  <span className="ml-auto pl-3 text-xs text-(--muted)">{lockedReason(step.status)}</span>
                ) : (
                  <span className="ml-auto pl-3 text-(--muted)" aria-hidden>
                    ›
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>,
    document.body,
  )
}

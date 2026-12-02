import { useEffect, useRef, useState, type ReactNode } from 'react'
import { scrollIntoView } from '../../lib/scroll'
import { StepBarSlot } from './StepBar'

interface Props {
  n: number
  title: string
  status: 'done' | 'active' | 'locked' | 'unbuilt'
  open: boolean
  summary?: string
  onToggle: () => void
  children?: ReactNode
}

const navButton = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'

/** Collapsible wrapper shared by every step; collapsed cards form a compact vertical list. */
export function StepCard({ n, title, status, open, summary, onToggle, children }: Props) {
  const locked = status === 'locked' || status === 'unbuilt'
  const shown = open && !locked
  const card = useRef<HTMLElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  // Where a step can put its own buttons in the sticky bar (see StepActions).
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  // Whether the open step is taller than the window, which is when it gets the navigation buttons.
  const [tall, setTall] = useState(false)

  useEffect(() => {
    const el = body.current
    if (!el) return
    const measure = () => setTall(el.offsetHeight > window.innerHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [shown])

  const goTop = () => card.current && scrollIntoView(card.current, 'start')
  const goBottom = () => bottom.current && scrollIntoView(bottom.current, 'end')
  // Collapses the step and keeps its (now short) card in view instead of leaving the page scrolled far below it.
  const minimize = () => {
    const el = card.current
    onToggle()
    if (el) requestAnimationFrame(() => scrollIntoView(el, 'nearest'))
  }

  return (
    <section ref={card} data-step-open={shown ? '' : undefined} className="rounded-lg border border-(--line) bg-(--surface)">
      <button
        type="button"
        onClick={onToggle}
        disabled={locked}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-(--accent) disabled:cursor-default"
      >
        <span
          className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
            status === 'done'
              ? 'bg-(--accent) text-(--accent-ink)'
              : status === 'active'
                ? 'border border-(--accent) text-(--accent)'
                : 'border border-(--line) text-(--muted)'
          }`}
        >
          {status === 'done' ? '✓' : n}
        </span>
        <span className={`font-medium ${locked ? 'text-(--muted)' : ''}`}>{title}</span>
        {!open && summary && <span className="ml-2 min-w-0 flex-1 truncate text-sm text-(--muted)">{summary}</span>}
        {locked && <span className="ml-auto text-xs text-(--muted)">{status === 'unbuilt' ? 'Not built yet' : 'Finish the earlier steps first'}</span>}
        {!locked && (
          <span className={`ml-auto text-(--muted) transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden>
            ›
          </span>
        )}
      </button>
      {shown && (
        <div className="border-t border-(--line) px-4 py-4">
          {/* Sticks to the top of the page while a long step scrolls underneath; hidden while it holds no buttons. */}
          <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap gap-2 border-b border-(--line) bg-(--surface) px-4 py-3 [&:not(:has(button))]:hidden">
            <div ref={setSlot} className="contents" />
            {tall && (
              <>
                <button type="button" onClick={goTop} className={navButton}>
                  Go to top
                </button>
                <button type="button" onClick={goBottom} className={navButton}>
                  Go to bottom
                </button>
                <button type="button" onClick={minimize} className={navButton}>
                  Minimize
                </button>
              </>
            )}
          </div>
          <StepBarSlot.Provider value={slot}>
            <div ref={body}>{children}</div>
          </StepBarSlot.Provider>
          {/* The end of the step, which "Go to bottom" scrolls to. */}
          <div ref={bottom} />
        </div>
      )}
    </section>
  )
}

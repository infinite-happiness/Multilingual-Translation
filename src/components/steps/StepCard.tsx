import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { StepKey } from '../../features/translation/steps'
import { scrollIntoView, scrollToStickyBar } from '../../lib/scroll'
import { ArrowDownToLineIcon, ArrowUpToLineIcon, ChevronsUpDownIcon, ChevronsUpIcon } from './BarIcons'
import { StatusBadge, type StepStatus } from './StatusBadge'
import { BarButton, StepBarSlot, useStepBarSlots } from './StepBar'
import { StepChooser, type ChooserStep } from './StepChooser'
import { StepSaveButton } from './StepSaveButton'

interface Props {
  /** Which step the card is, so the chooser can tell it apart from the others. */
  stepKey: StepKey
  n: number
  title: string
  status: StepStatus
  open: boolean
  summary?: string
  /** Shown after the summary while the step is minimized. The summary keeps its full text and this is what gets truncated. */
  detail?: string
  onToggle: () => void
  /** Every step, for the chooser in the sticky bar. */
  steps: ChooserStep[]
  /** Called when the chooser picks another step; the card itself deals with a pick of its own step. */
  onSwitch: (to: StepKey) => void
  children?: ReactNode
}

/** Media query for Tailwind's md breakpoint, from which the sidebar is shown and the top bar is not. */
const DESKTOP = '(min-width: 768px)'

/** Space the menu button takes in the top bar of small screens: its padding plus the button itself. A bar that sticks there starts right after it. */
const MENU_BUTTON_SPACE = 44

/** Margins, in pixels, that stretch the sticky bar over the whole width of the scrolling area. */
interface Stretch {
  left: number
  right: number
}

/**
 * Measures the margins that make the bar, which sits inside the padding of `frame`, reach from the left edge of the scrolling area
 * (or from the menu button on small screens) to its right edge, not counting the scrollbar.
 */
function measureStretch(frame: HTMLElement): Stretch | null {
  const area = frame.closest('main')
  if (!area) return null
  const box = frame.getBoundingClientRect()
  const areaBox = area.getBoundingClientRect()
  const style = getComputedStyle(frame)
  const start = areaBox.left + (window.matchMedia(DESKTOP).matches ? 0 : MENU_BUTTON_SPACE)
  const end = areaBox.left + area.clientWidth
  return {
    left: start - (box.left + parseFloat(style.paddingLeft)),
    right: box.right - parseFloat(style.paddingRight) - end,
  }
}

/** Collapsible wrapper shared by every step; collapsed cards form a compact vertical list. */
export function StepCard({ stepKey, n, title, status, open, summary, detail, onToggle, steps, onSwitch, children }: Props) {
  const locked = status === 'locked' || status === 'unbuilt'
  const shown = open && !locked
  const card = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  // Zero-height marker at the place of the sticky bar; once it has scrolled out of view at the top, the bar is stuck.
  const marker = useRef<HTMLDivElement>(null)
  // Where a step can put its own buttons in the sticky bar (see StepActions).
  const [mainSlot, setMainSlot] = useState<HTMLElement | null>(null)
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const slots = useStepBarSlots(mainSlot, slot)
  // Whether the open step is taller than the window, which is when it gets the navigation buttons.
  const [tall, setTall] = useState(false)
  // Set while the bar is stuck to the top of the scrolling area, so it can take the width of that area instead of the width of the step.
  const [stretch, setStretch] = useState<Stretch | null>(null)
  // The button the step chooser hangs from while it is open, which is null while it is closed.
  const [chooser, setChooser] = useState<HTMLElement | null>(null)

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

  useEffect(() => {
    const el = marker.current
    const box = frame.current
    if (!el || !box) return
    let stuck = false
    const update = () => setStretch(stuck ? measureStretch(box) : null)
    const observer = new IntersectionObserver(
      ([entry]) => {
        stuck = !entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0)
        update()
      },
      { root: box.closest('main') },
    )
    observer.observe(el)
    // The measured margins depend on the width of the window, so they are measured again when it changes.
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [shown])

  const goTop = () => card.current && scrollToStickyBar(card.current)
  const goBottom = () => bottom.current && scrollIntoView(bottom.current, 'end')
  // Collapses the step and keeps its (now short) card in view instead of leaving the page scrolled far below it.
  const minimize = () => {
    const el = card.current
    onToggle()
    if (el) requestAnimationFrame(() => scrollIntoView(el, 'nearest'))
  }

  // Opening a step scrolls it so that its sticky bar is showing; closing it needs no scrolling.
  const toggleFromHeader = () => {
    const el = card.current
    onToggle()
    if (!open && el) requestAnimationFrame(() => scrollToStickyBar(el))
  }

  // The chooser hangs from the button that was clicked: the title on large screens, an icon on small ones.
  const toggleChooser = (e: MouseEvent<HTMLElement>) => {
    const button = e.currentTarget
    setChooser((current) => (current ? null : button))
  }
  // Choosing another step minimizes this one and opens that one; choosing this step only scrolls to its top.
  const choose = (key: StepKey) => {
    setChooser(null)
    if (key === stepKey) goTop()
    else onSwitch(key)
  }

  return (
    <section ref={card} data-step-key={stepKey} data-step-open={shown ? '' : undefined} className="rounded-lg border border-(--line) bg-(--surface)">
      <button
        type="button"
        onClick={toggleFromHeader}
        disabled={locked}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-(--accent) disabled:cursor-default"
      >
        <StatusBadge n={n} status={status} />
        <span className={`font-medium ${locked ? 'text-(--muted)' : ''}`}>{title}</span>
        {!open && summary && <span className={`ml-2 min-w-0 text-sm text-(--muted) ${detail ? 'max-w-full shrink-0' : 'flex-1 truncate'}`}>{summary}</span>}
        {!open && detail && <span className="ml-2 min-w-0 flex-1 truncate text-sm text-(--muted)">{detail}</span>}
        {locked && <span className="ml-auto text-xs text-(--muted)">{status === 'unbuilt' ? 'Not built yet' : 'Finish the earlier steps first'}</span>}
        {!locked && (
          <span className={`ml-auto text-(--muted) transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden>
            ›
          </span>
        )}
      </button>
      {shown && (
        <div ref={frame} className="overflow-y-clip border-t border-(--line) px-4 py-4">
          <div ref={marker} data-step-start aria-hidden />
          {/*
            Sticks to the top of the page while a long step scrolls underneath. On small screens it is one scrolling row of icons that, when
            stuck, takes the place of the top bar next to the menu button; on large screens it is wider than the step while stuck, with the
            title of the step on the left and the buttons in the middle. A step without buttons of its own only shows it while stuck, and
            then it takes no room in the page (the negative bottom margin cancels its height). The step's own buttons are the ones that
            are not marked `data-bar-extra`; the clipping of the frame keeps the bar inside the step's card when the card ends.
          */}
          <div
            style={stretch ? { marginLeft: stretch.left, marginRight: stretch.right } : undefined}
            className={`sticky top-0 z-[25] -mx-4 mb-4 flex items-center gap-2 border-b border-(--line) bg-(--surface) px-4 md:min-h-16 md:justify-center md:py-3 md:[&:not(:has(button:not([data-bar-extra])))]:-mb-16 max-md:h-12 max-md:overflow-x-auto max-md:px-2 max-md:[&:not(:has(button:not([data-bar-extra])))]:-mb-12 ${
              stretch ? 'md:px-8' : '[&:not(:has(button:not([data-bar-extra])))]:hidden'
            }`}
          >
            {stretch && (
              <>
                <button
                  type="button"
                  data-bar-extra
                  onClick={toggleChooser}
                  aria-expanded={chooser !== null}
                  title="Choose another step"
                  className="flex min-w-0 flex-1 items-center gap-3 text-left max-md:hidden"
                >
                  <StatusBadge n={n} status={status} />
                  <span className="truncate font-medium">{title}</span>
                  <span className="shrink-0 text-(--muted)">
                    <ChevronsUpDownIcon />
                  </span>
                </button>
                {/* On small screens the title is not shown, so an icon button opens the chooser. */}
                <button
                  type="button"
                  data-bar-extra
                  onClick={toggleChooser}
                  aria-expanded={chooser !== null}
                  aria-label="Choose another step"
                  title="Choose another step"
                  className="grid size-9 shrink-0 place-items-center rounded-md border border-(--line) hover:border-(--muted) md:hidden"
                >
                  <ChevronsUpDownIcon />
                </button>
              </>
            )}
            {/* On small screens the group disappears (`contents`), so its buttons are items of the scrolling row themselves. */}
            <div className="flex min-w-0 flex-wrap items-center justify-center gap-2 max-md:contents">
              <div ref={setMainSlot} className="contents" />
              <StepSaveButton />
              <div ref={setSlot} className="contents" />
              {tall && (
                <>
                  <BarButton label="Go to top" icon={<ArrowUpToLineIcon />} onClick={goTop} />
                  <BarButton label="Go to bottom" icon={<ArrowDownToLineIcon />} onClick={goBottom} />
                  <BarButton label="Minimize" icon={<ChevronsUpIcon />} onClick={minimize} />
                </>
              )}
            </div>
            {/* Balances the title, so the buttons stay in the middle of the bar. */}
            {stretch && <div aria-hidden className="flex-1 max-md:hidden" />}
          </div>
          {chooser && <StepChooser steps={steps} current={stepKey} anchor={chooser} onPick={choose} onClose={() => setChooser(null)} />}
          <StepBarSlot.Provider value={slots}>
            <div ref={body}>{children}</div>
          </StepBarSlot.Provider>
          {/* The end of the step, which "Go to bottom" scrolls to. */}
          <div ref={bottom} />
        </div>
      )}
    </section>
  )
}

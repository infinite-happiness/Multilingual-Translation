import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EditIcon } from '../EditIcon'
import type { FinalSentenceData } from '../../features/translation/finalText'

/** The colour of a sentence that is not completed yet. */
export const notCompletedStyle = 'text-(--tone-green)'
/** The subtle dotted underline of a sentence that has a comment. */
export const commentStyle = 'underline decoration-dotted decoration-1 decoration-(--tone-red)/70 underline-offset-4'

/** Where the tooltip is attached: the horizontal position of the pointer and the top and bottom of the line it is on. */
interface Anchor {
  x: number
  top: number
  bottom: number
}

/** Time the tooltip stays after the pointer leaves, so the pointer can move onto the tooltip. */
const HIDE_DELAY = 150
/** Space between the tooltip and the line of text, and between the tooltip and the edge of the screen. */
const GAP = 4
const MARGIN = 8

interface Props {
  sentence: FinalSentenceData
  /** Called when the edit button of the tooltip is pressed. */
  onEdit: () => void
}

/**
 * A translated sentence inside the final text. Hovering (mouse), tapping or pressing Enter shows a tooltip with the
 * original sentence, the comment and an edit button.
 */
export function FinalSentence({ sentence, onEdit }: Props) {
  const { translation, original, comment, completed } = sentence
  const hasComment = comment.trim() !== ''
  const [anchor, setAnchor] = useState<Anchor | null>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const hideTimer = useRef<number | undefined>(undefined)
  // The kind of the last pointer that touched the sentence: a click from a mouse keeps the tooltip open, a tap toggles it.
  const lastPointer = useRef('mouse')
  const tooltipId = useId()

  const cancelHide = () => window.clearTimeout(hideTimer.current)
  const hideSoon = () => {
    cancelHide()
    hideTimer.current = window.setTimeout(() => setAnchor(null), HIDE_DELAY)
  }
  const close = () => {
    cancelHide()
    setAnchor(null)
  }

  // Attaches the tooltip to the line of the sentence nearest to the point. A sentence that wraps has one rectangle per line.
  const show = (x: number, y: number) => {
    cancelHide()
    const lines = Array.from(textRef.current?.getClientRects() ?? [])
    if (lines.length === 0) return
    const middle = (line: DOMRect) => (line.top + line.bottom) / 2
    const nearest = lines.reduce((best, line) => (Math.abs(y - middle(line)) < Math.abs(y - middle(best)) ? line : best))
    setAnchor({ x, top: nearest.top, bottom: nearest.bottom })
  }

  // Places the tooltip once its size is known: below the line, or above it when there is no room below, and inside the screen sideways.
  useLayoutEffect(() => {
    const el = tooltipRef.current
    if (!anchor || !el) return
    const { width, height } = el.getBoundingClientRect()
    const left = Math.min(anchor.x - 16, window.innerWidth - width - MARGIN)
    const fitsBelow = anchor.bottom + GAP + height <= window.innerHeight - MARGIN
    el.style.left = `${Math.max(left, MARGIN)}px`
    el.style.top = `${fitsBelow ? anchor.bottom + GAP : Math.max(anchor.top - GAP - height, MARGIN)}px`
  }, [anchor])

  // While the tooltip is open: a press outside it, Escape and scrolling close it (it is fixed on the screen, so it would drift away from its sentence).
  useEffect(() => {
    if (!anchor) return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!textRef.current?.contains(target) && !tooltipRef.current?.contains(target)) setAnchor(null)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAnchor(null)
    }
    const onScroll = () => setAnchor(null)
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [anchor])

  // A pending hide must not fire after the sentence is gone.
  useEffect(() => () => window.clearTimeout(hideTimer.current), [])

  const style = [
    'cursor-pointer rounded-sm box-decoration-clone hover:bg-(--raised) focus-visible:outline-2 focus-visible:outline-(--accent)',
    anchor ? 'bg-(--raised)' : '',
    completed ? '' : notCompletedStyle,
    hasComment ? commentStyle : '',
  ].join(' ')

  return (
    <>
      <span
        ref={textRef}
        role="button"
        tabIndex={0}
        aria-expanded={anchor !== null}
        aria-describedby={anchor ? tooltipId : undefined}
        onPointerDown={(e) => {
          lastPointer.current = e.pointerType
        }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && show(e.clientX, e.clientY)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && hideSoon()}
        onClick={(e) => {
          if (lastPointer.current === 'mouse' || !anchor) show(e.clientX, e.clientY)
          else close()
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          if (anchor) {
            close()
            return
          }
          const first = textRef.current?.getClientRects()[0]
          if (first) show(first.left, first.top)
        }}
        className={style}
      >
        {translation}
      </span>
      {/* Rendered beside the sentence and not inside it, so presses inside the tooltip do not reach the sentence's own handlers. */}
      {anchor &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            onPointerEnter={(e) => e.pointerType === 'mouse' && cancelHide()}
            onPointerLeave={(e) => e.pointerType === 'mouse' && hideSoon()}
            className="fixed top-0 left-0 z-50 w-80 max-w-[calc(100vw-1rem)] space-y-2 rounded-lg border border-(--line) bg-(--surface) p-3 text-sm leading-relaxed text-(--text) shadow-lg"
          >
            <div>
              <div className="text-xs text-(--muted)">Original</div>
              <p className="break-words">{original}</p>
            </div>
            {hasComment && (
              <div>
                <div className="text-xs text-(--tone-red)">Comment</div>
                <p className="break-words whitespace-pre-wrap">{comment}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                close()
                onEdit()
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-(--line) px-3 py-1.5 hover:border-(--muted)"
            >
              <EditIcon />
              Edit
            </button>
          </div>,
          document.body,
        )}
    </>
  )
}

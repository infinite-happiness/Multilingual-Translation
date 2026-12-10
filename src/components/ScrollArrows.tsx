import { useRef } from 'react'
import { scrollToEnd, scrollToStart } from '../lib/scroll'
import { ArrowDownToLineIcon, ArrowUpToLineIcon } from './steps/BarIcons'

const arrowClass =
  'fixed right-6 z-10 grid size-11 place-items-center rounded-full border border-(--line) bg-(--surface) text-(--muted) shadow-lg hover:border-(--accent) hover:text-(--accent)'

interface Props {
  /** Whether part of the page is above the visible part, which shows the arrow up. */
  above: boolean
  /** Whether part of the page is below the visible part, which shows the arrow down. */
  below: boolean
  /** Called right before the page jumps, with true for a jump to the top and false for a jump to the bottom. */
  onJump?: (toTop: boolean) => void
}

/** An arrow up and an arrow down that scroll the page to its top and to its bottom, each shown only when there is more in that direction. */
export function ScrollArrows({ above, below, onJump }: Props) {
  const anchor = useRef<HTMLDivElement>(null)
  return (
    <div ref={anchor}>
      {above && (
        <button
          type="button"
          onClick={() => {
            if (!anchor.current) return
            onJump?.(true)
            scrollToStart(anchor.current)
          }}
          aria-label="Go to the top"
          title="More above, go to the top"
          className={`${arrowClass} bottom-20`}
        >
          <ArrowUpToLineIcon />
        </button>
      )}
      {below && (
        <button
          type="button"
          onClick={() => {
            if (!anchor.current) return
            onJump?.(false)
            scrollToEnd(anchor.current)
          }}
          aria-label="Go to the bottom"
          title="More below, go to the bottom"
          className={`${arrowClass} bottom-6`}
        >
          <ArrowDownToLineIcon />
        </button>
      )}
    </div>
  )
}

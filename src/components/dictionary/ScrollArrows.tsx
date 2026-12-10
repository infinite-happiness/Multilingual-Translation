import { useRef } from 'react'
import { scrollToEnd, scrollToStart } from '../../lib/scroll'
import { ArrowDownToLineIcon, ArrowUpToLineIcon } from '../steps/BarIcons'

const arrowClass =
  'fixed right-6 z-10 grid size-11 place-items-center rounded-full border border-(--line) bg-(--surface) text-(--muted) shadow-lg hover:border-(--accent) hover:text-(--accent)'

interface Props {
  /** Whether part of the page is above the visible part, which shows the arrow up. */
  above: boolean
  /** Whether part of the page is below the visible part, which shows the arrow down. */
  below: boolean
}

/** An arrow up and an arrow down that scroll the page to its top and to its bottom, each shown only when there is more in that direction. */
export function ScrollArrows({ above, below }: Props) {
  const anchor = useRef<HTMLDivElement>(null)
  return (
    <div ref={anchor}>
      {above && (
        <button
          type="button"
          onClick={() => anchor.current && scrollToStart(anchor.current)}
          aria-label="Go to the top"
          title="More words above, go to the top"
          className={`${arrowClass} bottom-20`}
        >
          <ArrowUpToLineIcon />
        </button>
      )}
      {below && (
        <button
          type="button"
          onClick={() => anchor.current && scrollToEnd(anchor.current)}
          aria-label="Go to the bottom"
          title="More words below, go to the bottom"
          className={`${arrowClass} bottom-6`}
        >
          <ArrowDownToLineIcon />
        </button>
      )}
    </div>
  )
}

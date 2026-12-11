import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { StepKey } from '../features/translation/steps'
import { readValues, writeValues } from './viewState'

/** What the main area shows: one step of a translation, or the dictionary of a language. */
export type View = { kind: 'step'; translation: string; step: StepKey } | { kind: 'dictionary'; language: string }

/** Marks the state of a stop in the browser's back/forward list as one written by this hook. */
const MARKER = 'mlt-view'
/** How long to wait after scrolling before the position is written to the current stop, so scrolling does not write on every event. */
const SAVE_DELAY = 200
/** How long to wait for the browser to move on past a skipped stop before concluding that there is no stop beyond it. */
const SKIP_WAIT = 150

/** What is kept in the state of one stop of the back/forward list. */
interface Stop {
  app: typeof MARKER
  /** The place of the stop in the list, which tells the direction of a move between two stops. */
  index: number
  view: View
  /** Scroll position of the scrolling area at the stop. */
  scroll: number
}

const stopOf = (index: number, view: View, scroll: number): Stop => ({ app: MARKER, index, view, scroll })

const isStop = (state: unknown): state is Stop => typeof state === 'object' && state !== null && (state as Stop).app === MARKER

/** Tells views apart: a step is identified by its translation and its own key, a dictionary by its language. */
export const keyOf = (view: View) => (view.kind === 'dictionary' ? `dictionary:${view.language}` : `step:${view.translation}:${view.step}`)

/** The filters of each stop, by its place in the list. Like the other remembered values they are kept in memory only. */
type Filters = Map<number, Record<string, unknown>>

/** Remembers the filters a stop is left with. Only the Translation step has filters that belong to a stop. */
const keepFilters = (filters: Filters, { index, view }: { index: number; view: View }) => {
  if (view.kind === 'step' && view.step === 'translate') filters.set(index, readValues(keyOf(view), ['query', 'commentsOnly']))
  else filters.delete(index)
}

interface Options {
  /** The view that is being shown. */
  view: View
  /** The scrolling area that holds the view. */
  scroller: RefObject<HTMLElement | null>
  /** Shows a view from the list. Returns false, without changing anything, when the view is gone, for example because its translation was deleted. */
  show: (view: View) => boolean
}

/**
 * Makes the browser's back and forward buttons move between views and scroll positions. Every change of view becomes a stop in the
 * browser's back/forward list, and so does every jump made with the function that is returned. The address stays the same.
 * Returns that function, to be called right before the scroll position jumps (to the top or to the bottom of the view).
 */
export function useViewHistory({ view, scroller, show }: Options): (toTop: boolean) => void {
  const key = keyOf(view)
  // The stop the browser is on; null until the first view has been described.
  const current = useRef<{ index: number; view: View } | null>(null)
  // The key of the view that was drawn last.
  const shownKey = useRef<string | null>(null)
  // The last scroll position seen. When the view changes the new view is already drawn, so the position that is left is only known from here.
  const position = useRef(0)
  // True while a stop from the list is being shown, so that showing it does not add a stop.
  const restoring = useRef(false)
  // True while the browser is asked to move on past a stop that could not be shown.
  const skipping = useRef(false)
  const filters = useRef<Filters>(new Map())
  // The latest view and show function, for the listeners that are only set up once.
  const shownView = useRef(view)
  const showRef = useRef(show)

  useEffect(() => {
    shownView.current = view
    showRef.current = show
  })

  // Describes the view in the list. This runs before the browser draws, and before the scroll position of the new view has been reported.
  useLayoutEffect(() => {
    if (shownKey.current === key) return
    const now = scroller.current?.scrollTop ?? 0
    const stop = current.current
    if (!stop) {
      // The first view. After a reload the page is on a stop that was written earlier, which keeps its place in the list.
      const index = isStop(window.history.state) ? window.history.state.index : 0
      current.current = { index, view }
      window.history.replaceState(stopOf(index, view, now), '')
    } else if (restoring.current) {
      // The browser is already on the stop being shown. The stop only needs a correction when the view differs from it,
      // which happens when a step is no longer available.
      if (keyOf(stop.view) !== key) {
        current.current = { index: stop.index, view }
        window.history.replaceState(stopOf(stop.index, view, now), '')
      }
    } else {
      // A new view: the stop that is left remembers where it was left, and the new view gets a stop of its own.
      const index = stop.index + 1
      keepFilters(filters.current, stop)
      window.history.replaceState(stopOf(stop.index, stop.view, position.current), '')
      current.current = { index, view }
      window.history.pushState(stopOf(index, view, now), '')
    }
    shownKey.current = key
    position.current = now
  }, [key, view, scroller])

  // Keeps the position of the current stop up to date, so that going forward again returns to where the view was left.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    let timer: number | undefined
    const onScroll = () => {
      position.current = el.scrollTop
      if (timer !== undefined) return
      timer = window.setTimeout(() => {
        timer = undefined
        const stop = current.current
        if (stop) window.history.replaceState(stopOf(stop.index, stop.view, position.current), '')
      }, SAVE_DELAY)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      window.clearTimeout(timer)
    }
  }, [scroller])

  // Shows the stop that the back or forward button moved to.
  useEffect(() => {
    let skipTimer: number | undefined
    const onPopState = (event: PopStateEvent) => {
      skipping.current = false
      const previous = current.current
      if (!isStop(event.state) || !previous || event.state.index === previous.index) return
      const stop = event.state
      current.current = { index: stop.index, view: stop.view }
      keepFilters(filters.current, previous)
      const kept = filters.current.get(stop.index)
      if (kept) writeValues(keyOf(stop.view), kept)

      if (!showRef.current(stop.view)) {
        // The view is gone, so the browser moves on in the same direction, to the stop beyond it.
        skipping.current = true
        window.history.go(Math.sign(stop.index - previous.index))
        // When there is no stop beyond it the browser stays where it is, and the stop then describes the view that is still shown.
        skipTimer = window.setTimeout(() => {
          if (!skipping.current) return
          skipping.current = false
          current.current = { index: stop.index, view: shownView.current }
          window.history.replaceState(stopOf(stop.index, shownView.current, position.current), '')
        }, SKIP_WAIT)
        return
      }

      restoring.current = true
      // The view has been drawn by the next frame, so the scroll position can be set then.
      requestAnimationFrame(() => {
        restoring.current = false
        const el = scroller.current
        // A view that could not be shown as stored (a step that is no longer available) keeps its own position.
        if (!el || shownKey.current !== keyOf(stop.view)) return
        el.scrollTop = stop.scroll
        position.current = stop.scroll
      })
    }
    window.addEventListener('popstate', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.clearTimeout(skipTimer)
    }
  }, [scroller])

  // A jump of the scroll position within a view gets a stop, so that back returns to where the jump started.
  return useCallback(
    (toTop: boolean) => {
      const el = scroller.current
      const stop = current.current
      // Jumping to the top while already there moves nothing, so it does not get a stop.
      if (!el || !stop || (toTop && el.scrollTop <= 1)) return
      const index = stop.index + 1
      keepFilters(filters.current, stop)
      window.history.replaceState(stopOf(stop.index, stop.view, el.scrollTop), '')
      current.current = { index, view: stop.view }
      window.history.pushState(stopOf(index, stop.view, el.scrollTop), '')
    },
    [scroller],
  )
}

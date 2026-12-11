import { createContext, useCallback, useContext, useLayoutEffect, useReducer, useRef, type RefObject, type SetStateAction } from 'react'

// What each view (a step of a translation, or a dictionary) looked like when it was last shown. It is kept in memory only,
// so it lasts until the page is reloaded.

type TextField = HTMLInputElement | HTMLTextAreaElement

/** Where a view was left: its scroll position, and the text field that had the focus with the selection in it. */
interface Place {
  scroll: number
  field: { id: string; start: number | null; end: number | null } | null
}

/** A remembered value, with what it was based on when it was entered. */
interface Remembered<T> {
  basis: unknown
  value: T
}

const places = new Map<string, Place>()
const values = new Map<string, unknown>()
// Whether the view shown last had been shown before.
let revisit = false
// Redraw the components that use remembered values, for when values are put back from outside.
const redrawers = new Set<() => void>()

/** The key of the view being drawn, which keeps the values of different views apart. */
export const ViewKeyContext = createContext('')

/** Whether the view shown now had been shown before, and therefore got its own scroll position back. */
export const isRevisit = () => revisit

/** The remembered values of a view with the given names; a name without a value is left out. */
export function readValues(viewKey: string, names: string[]): Record<string, unknown> {
  const found: Record<string, unknown> = {}
  for (const name of names) {
    const state = values.get(`${viewKey}/${name}`) as Remembered<unknown> | undefined
    if (state) found[name] = state.value
  }
  return found
}

/** Replaces remembered values of a view. Only for values that useStepState holds without a `basis`. */
export function writeValues(viewKey: string, next: Record<string, unknown>) {
  for (const [name, value] of Object.entries(next)) values.set(`${viewKey}/${name}`, { basis: undefined, value })
  redrawers.forEach((redraw) => redraw())
}

/** Sets up a view before it is opened: with the given values, scrolled to its top and without a focused field. */
export function prepareView(viewKey: string, next: Record<string, unknown>) {
  writeValues(viewKey, next)
  places.set(viewKey, { scroll: 0, field: null })
}

/**
 * Like useState, but the value is remembered for the view, so it is still there when the view is shown again.
 * `basis` is for a value that is an editable copy of saved data: when the saved data changes, the copy starts over from `initial`.
 */
export function useStepState<T>(name: string, initial: T, basis?: unknown): [T, (next: SetStateAction<T>) => void] {
  const key = `${useContext(ViewKeyContext)}/${name}`
  const [, redraw] = useReducer((count: number) => count + 1, 0)
  let state = values.get(key) as Remembered<T> | undefined
  if (!state || !Object.is(state.basis, basis)) {
    state = { basis, value: initial }
    values.set(key, state)
  }

  useLayoutEffect(() => {
    redrawers.add(redraw)
    return () => {
      redrawers.delete(redraw)
    }
  }, [])

  // The value is stored right away, so a change made just before the view is left is not lost.
  const set = useCallback(
    (next: SetStateAction<T>) => {
      const previous = values.get(key) as Remembered<T>
      const value = typeof next === 'function' ? (next as (value: T) => T)(previous.value) : next
      values.set(key, { basis: previous.basis, value })
      redraw()
    },
    [key],
  )

  return [state.value, set]
}

const isTextField = (target: EventTarget | null): target is TextField =>
  target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && target.type !== 'checkbox' && target.type !== 'radio')

interface Options {
  /** The key of the view being shown. */
  viewKey: string
  /** The scrolling area that holds the view. */
  scroller: RefObject<HTMLElement | null>
  /** The element around the view and its bar, where the focus is followed. */
  area: RefObject<HTMLElement | null>
  /** Id of the field to focus in a view that has not been shown before, if the view has such a field. */
  fallbackFocus: string
}

/** Gives a view that is shown again the scroll position and the focused field it was left with. */
export function useRememberedPlace({ viewKey, scroller, area, fallbackFocus }: Options) {
  const shown = useRef<string | null>(null)
  // The text field of the shown view that was focused last. Only fields with an id can be found again.
  const field = useRef<TextField | null>(null)

  // Follows the scroll position and the focus of the shown view. Set up before the effect below, so a restored focus is seen too.
  useLayoutEffect(() => {
    const main = scroller.current
    const root = area.current
    if (!main || !root) return
    const onScroll = () => {
      const place = shown.current === null ? undefined : places.get(shown.current)
      if (place) place.scroll = main.scrollTop
    }
    const onFocus = (e: FocusEvent) => {
      if (isTextField(e.target) && e.target.id) field.current = e.target
    }
    main.addEventListener('scroll', onScroll, { passive: true })
    root.addEventListener('focusin', onFocus)
    return () => {
      main.removeEventListener('scroll', onScroll)
      root.removeEventListener('focusin', onFocus)
    }
  }, [scroller, area])

  useLayoutEffect(() => {
    if (shown.current === viewKey) return
    const main = scroller.current
    if (!main) return
    // The view that is left keeps the field that had the focus; an element still tells its selection after it was removed.
    const left = shown.current === null ? undefined : places.get(shown.current)
    const last = field.current
    if (left && last) left.field = { id: last.id, start: last.selectionStart, end: last.selectionEnd }
    field.current = null
    shown.current = viewKey

    const place = places.get(viewKey)
    revisit = !!place
    if (!place) places.set(viewKey, { scroll: main.scrollTop, field: null })
    const { scroll, field: target } = place ?? { scroll: null, field: null }

    // A microtask runs once the bar of the step has its buttons, and before the browser history sets a scroll position of its own.
    queueMicrotask(() => {
      if (scroll === null) {
        if (fallbackFocus) document.getElementById(fallbackFocus)?.focus()
        return
      }
      const element = target && (document.getElementById(target.id) as TextField | null)
      if (target && element) {
        element.focus({ preventScroll: true })
        if (target.start !== null && target.end !== null) element.setSelectionRange(target.start, target.end)
      }
      main.scrollTop = scroll
    })
  }, [viewKey, scroller, fallbackFocus])
}

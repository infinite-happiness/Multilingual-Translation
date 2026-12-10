import { isRevisit } from './viewState'

/** Smooth scrolling, unless the system asks to reduce motion. */
const scrollBehavior = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

/** Scrolls an element into view, without animation when the system asks to reduce motion. */
export function scrollIntoView(el: Element, block: ScrollLogicalPosition) {
  el.scrollIntoView({ behavior: scrollBehavior(), block })
}

/** Scrolls the area that holds a step back to its start. */
export function scrollToStart(step: Element) {
  step.closest('main')?.scrollTo({ top: 0, behavior: scrollBehavior() })
}

/** Scrolls the area that holds an element to its end. */
export function scrollToEnd(el: Element) {
  const main = el.closest('main')
  main?.scrollTo({ top: main.scrollHeight, behavior: scrollBehavior() })
}

/** Focuses the translation field of a sentence and scrolls it to the middle of the view. Does nothing when the field is not shown. */
export function focusTranslation(n: number) {
  const field = document.getElementById(`translation-${n}`)
  if (!field) return
  field.focus({ preventScroll: true })
  scrollIntoView(field, 'center')
}

/**
 * Call right after another step was opened: once it has rendered, and if it has not been shown before, scrolls to its start
 * and focuses its first text field, with the cursor at the end of any text in it. A step shown before keeps the place it was left at.
 */
export function focusOpenStep() {
  requestAnimationFrame(() => {
    if (isRevisit()) return
    const card = document.querySelector<HTMLElement>('[data-step-open]')
    if (!card) return
    const field = card.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'input:not([type=checkbox], [type=radio], [type=hidden], [disabled]), textarea:not([disabled], [readonly])',
    )
    // Focus first and scroll last: placing the cursor can scroll the page to reveal the field, and the start of the step has to win.
    if (field) {
      field.focus({ preventScroll: true })
      field.setSelectionRange(field.value.length, field.value.length)
    }
    scrollToStart(card)
  })
}

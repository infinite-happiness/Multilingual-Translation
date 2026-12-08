/** Smooth scrolling, unless the system asks to reduce motion. */
const scrollBehavior = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

/** Scrolls an element into view, without animation when the system asks to reduce motion. */
export function scrollIntoView(el: Element, block: ScrollLogicalPosition) {
  el.scrollIntoView({ behavior: scrollBehavior(), block })
}

/**
 * Scrolls a step so that its sticky bar is pinned to the top of the scrolling area, with the content of the step right below it. The
 * marker that sits where the bar would be ends up one pixel above the edge, which is what makes the bar count as stuck. A step that
 * is too short to scroll that far ends up as far as the page lets it.
 */
export function scrollToStickyBar(card: Element) {
  const marker = card.querySelector('[data-step-start]')
  const area = card.closest('main')
  if (!marker || !area) return
  const distance = marker.getBoundingClientRect().top - area.getBoundingClientRect().top
  area.scrollTo({ top: area.scrollTop + distance + 1, behavior: scrollBehavior() })
}

/** Focuses the translation field of a sentence and scrolls it to the middle of the view. Does nothing when the field is not shown. */
export function focusTranslation(n: number) {
  const field = document.getElementById(`translation-${n}`)
  if (!field) return
  field.focus({ preventScroll: true })
  scrollIntoView(field, 'center')
}

/**
 * Call right after a step was completed: once the step that opened next has rendered, scrolls it so that its sticky bar is showing
 * and focuses its first text field, with the cursor at the end of any text in it.
 */
export function focusOpenStep() {
  requestAnimationFrame(() => {
    const card = document.querySelector<HTMLElement>('[data-step-open]')
    if (!card) return
    const field = card.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'input:not([type=checkbox], [type=radio], [type=hidden], [disabled]), textarea:not([disabled], [readonly])',
    )
    // Focus first and scroll last: placing the cursor can scroll the page to reveal the field, and the position of the sticky bar has to win.
    if (field) {
      field.focus({ preventScroll: true })
      field.setSelectionRange(field.value.length, field.value.length)
    }
    scrollToStickyBar(card)
  })
}

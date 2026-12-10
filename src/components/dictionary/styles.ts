export const fieldClass = 'w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 outline-none focus:border-(--accent)'
export const secondaryButton = 'rounded-md border border-(--line) px-3 py-2 text-sm hover:border-(--muted) disabled:opacity-40'
export const primaryButton = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40'
/** The green look of the step buttons in the sticky bar (see BarButton), at the size of secondaryButton so the two can share a row. */
export const greenButton = 'rounded-md border border-(--tone-green) bg-(--tone-green)/15 px-3 py-2 text-sm hover:bg-(--tone-green)/25 disabled:opacity-40'
/** A smaller field for table rows, where several fields share one row. */
export const compactFieldClass = 'w-full rounded-md border border-(--line) bg-(--bg) px-2 py-1.5 text-sm outline-none focus:border-(--accent)'
/** A square button with a symbol, for the controls at the end of a table row. */
export const compactButton = 'grid size-8 place-items-center rounded-md border border-(--line) text-sm leading-none hover:border-(--muted) disabled:opacity-40'
/**
 * The columns of the translations table: number, translation, example and the row's buttons (three buttons of size-8 with
 * their gaps). Below the md breakpoint the example moves to a second line, see TranslationItem.
 */
export const translationColumns = 'grid-cols-[1.5rem_minmax(0,1fr)_auto] md:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1.5fr)_6.5rem]'

/** The classes of a text field that fills the width. */
export const field = 'w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 outline-none focus:border-(--accent)'

/** The classes of a rounded button for one of several choices; the chosen one is `active`. */
export const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 text-sm ${active ? 'border-(--accent) text-(--accent)' : 'border-(--line) text-(--muted) hover:text-(--text)'}`

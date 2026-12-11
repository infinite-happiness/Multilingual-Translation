import { useEffect, useRef, useState } from 'react'
import type { AddWhere } from '../../features/translation/sentences'

interface Props {
  /** The number of the sentence the menu belongs to, starting at 1, for the labels. */
  number: number
  onAdd: (where: AddWhere) => void
}

const OPTIONS: { where: AddWhere; label: string }[] = [
  { where: 'sentence-before', label: 'Add sentence before' },
  { where: 'sentence-after', label: 'Add sentence after' },
  { where: 'paragraph-before', label: 'Add paragraph before' },
  { where: 'paragraph-after', label: 'Add paragraph after' },
]

/** A plus button that opens a popup with the ways to add a sentence or a paragraph next to a sentence. */
export function AddSentenceMenu({ number, onAdd }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  // The popup closes when something outside it is pressed and when Escape is pressed.
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Add a sentence or a paragraph"
        aria-label={`Add a sentence or a paragraph next to sentence ${number}`}
        className="grid size-[34px] place-items-center rounded-md border border-(--line) text-(--muted) hover:border-(--muted) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-(--accent)"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-20 mt-1 min-w-48 rounded-md border border-(--line) bg-(--raised) py-1 shadow-lg">
          {OPTIONS.map(({ where, label }) => (
            <button
              key={where}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onAdd(where)
              }}
              className="block w-full px-3 py-1.5 text-left text-sm hover:bg-(--line)"
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

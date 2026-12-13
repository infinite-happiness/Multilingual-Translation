import { useEffect, useRef, useState } from 'react'
import { WordEditor, type PendingLink } from './WordEditor'

interface Props {
  /** The word to edit, or null when no word is open. */
  word: string | null
  /** Opens the dialog for a new word, which is typed in the dialog itself. */
  creating?: boolean
  language: string
  onClose: () => void
}

/** Dialog for the dictionary entry of a word, or for adding a new word. Escape or Cancel closes it without saving. */
export function WordDialog({ word, creating = false, language, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const saveButton = useRef<HTMLButtonElement>(null)
  // A link made in the editor switches the dialog to another word. The id changes every time, so the editor also restarts for the same word.
  const [navigation, setNavigation] = useState<{ word: string; id: number; link?: PendingLink } | null>(null)
  const open = creating || word !== null

  // Keeps the native dialog in step with whether a word is open.
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      // For a word that was opened, Enter saves at once. A new word starts in its Word field instead.
      if (!creating) saveButton.current?.focus()
    }
    if (!open && el.open) el.close()
  }, [open, creating])

  const close = () => {
    setNavigation(null)
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      onClose={close}
      aria-labelledby="word-title"
      className="m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-lg border border-(--line) bg-(--surface) p-6 text-(--text) backdrop:bg-black/60"
    >
      {/* Mounted only while open, so the editor starts from the stored entry (or an empty one) each time. */}
      {open && (
        <WordEditor
          key={navigation ? `link-${navigation.id}` : creating ? 'new' : word}
          word={navigation?.word ?? word ?? ''}
          creating={creating && !navigation}
          language={language}
          pending={navigation?.link}
          onNavigate={(target, link) => setNavigation((previous) => ({ word: target, id: (previous?.id ?? 0) + 1, link }))}
          onClose={close}
          saveRef={saveButton}
        />
      )}
    </dialog>
  )
}

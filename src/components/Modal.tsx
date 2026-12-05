import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  title: string
  onClose: () => void
  /** For content that needs room: wide on a desktop and the whole screen on a phone. */
  wide?: boolean
  children: ReactNode
}

/**
 * A dialog with a title. Its content is only mounted while the dialog is open, so it starts fresh every time. Put the
 * scrolling part in a ModalBody and the buttons in a ModalFooter.
 */
export function Modal({ open, title, onClose, wide, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // Keeps the native dialog in step with `open`.
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const size = wide
    ? 'max-w-4xl max-md:m-0 max-md:h-full max-md:max-h-none max-md:w-full max-md:max-w-none max-md:rounded-none'
    : 'max-w-lg'

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      aria-labelledby={titleId}
      // open:flex, since a plain flex would show the dialog while it is closed.
      className={`m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] flex-col rounded-lg border border-(--line) bg-(--surface) p-0 text-(--text) open:flex backdrop:bg-black/60 ${size}`}
    >
      {open && (
        <>
          <h2 id={titleId} className="px-6 pt-6 text-lg font-medium">
            {title}
          </h2>
          {children}
        </>
      )}
    </dialog>
  )
}

/** The part of a dialog that scrolls when it does not fit. */
export function ModalBody({ children }: { children: ReactNode }) {
  return <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">{children}</div>
}

/** The row of buttons at the bottom of a dialog. */
export function ModalFooter({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-2 border-t border-(--line) px-6 py-4">{children}</div>
}

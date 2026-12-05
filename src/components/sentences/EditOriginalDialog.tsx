import { useState } from 'react'
import { Modal, ModalBody, ModalFooter } from '../Modal'

interface Props {
  /** The number of the sentence that is edited, or null while the dialog is closed. */
  number: number | null
  /** The sentence as it is now. */
  original: string
  onSave: (original: string) => void
  onClose: () => void
}

const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'

// Lives inside the modal, which only mounts its content while it is open, so the field starts with the current sentence every time.
function EditForm({ number, original, onSave, onClose }: Omit<Props, 'number'> & { number: number }) {
  const [value, setValue] = useState(original)
  const trimmed = value.trim()

  return (
    <>
      <ModalBody>
        <label className="block text-sm text-(--muted)">
          Original sentence {number}
          <textarea
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            rows={3}
            className="mt-1 block w-full field-sizing-content resize-none rounded-md border border-(--line) bg-(--bg) px-3 py-2 leading-relaxed text-(--text) outline-none focus:border-(--accent)"
          />
        </label>
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="button" disabled={!trimmed || trimmed === original} onClick={() => onSave(trimmed)} className={primary}>
          Save
        </button>
      </ModalFooter>
    </>
  )
}

/** A dialog for changing the original text of a sentence. */
export function EditOriginalDialog({ number, original, onSave, onClose }: Props) {
  return (
    <Modal open={number !== null} title="Edit original sentence" onClose={onClose}>
      {number !== null && <EditForm number={number} original={original} onSave={onSave} onClose={onClose} />}
    </Modal>
  )
}

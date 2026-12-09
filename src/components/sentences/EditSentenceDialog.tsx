import { useState, type KeyboardEvent } from 'react'
import { Modal, ModalBody, ModalFooter } from '../Modal'
import type { SentenceItem } from '../../store/useStore'

/** The values of a sentence that the dialog can change; only the ones that differ from the sentence are present. */
export type SentenceChanges = Partial<Pick<SentenceItem, 'original' | 'translation' | 'comment' | 'completed'>>

interface Props {
  /** The position of the sentence that is edited, starting at 0, or null while the dialog is closed. */
  index: number | null
  sentence: SentenceItem | undefined
  onSave: (changes: SentenceChanges) => void
  onClose: () => void
}

const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'
const field = 'mt-1 block w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 leading-relaxed text-(--text) outline-none placeholder:text-(--muted) placeholder:opacity-60'

// Lives inside the modal, which only mounts its content while it is open, so the fields start with the current values every time.
function EditForm({ sentence, onSave, onClose }: Omit<Props, 'index' | 'sentence'> & { sentence: SentenceItem }) {
  const [original, setOriginal] = useState(sentence.original)
  const [translation, setTranslation] = useState(sentence.translation)
  const [comment, setComment] = useState(sentence.comment ?? '')
  const [completed, setCompleted] = useState(sentence.completed)

  // Values are compared trimmed, so whitespace that was already there does not count as a change.
  const changes: SentenceChanges = {}
  if (original.trim() !== sentence.original.trim()) changes.original = original.trim()
  if (translation.trim() !== sentence.translation.trim()) changes.translation = translation.trim()
  if (comment.trim() !== (sentence.comment ?? '').trim()) changes.comment = comment.trim()
  if (completed !== sentence.completed) changes.completed = completed

  // The final text only lists translated sentences, so a sentence needs both an original and a translation.
  const canSave = original.trim() !== '' && translation.trim() !== '' && Object.keys(changes).length > 0
  const saveOnEnter = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && canSave) onSave(changes)
  }

  return (
    <>
      <ModalBody>
        <label className="block text-sm text-(--muted)">
          Original
          <input type="text" value={original} onChange={(e) => setOriginal(e.target.value)} onKeyDown={saveOnEnter} className={field} />
        </label>
        <label className="block text-sm text-(--muted)">
          Translation
          <input type="text" autoFocus value={translation} onChange={(e) => setTranslation(e.target.value)} onKeyDown={saveOnEnter} className={`${field} text-(--tone-green)`} />
        </label>
        <label className="block text-sm text-(--muted)">
          Comment
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            placeholder="Write a comment"
            className={`${field} field-sizing-content resize-none focus:border-(--tone-red)`}
          />
        </label>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-(--muted)">{completed ? 'This sentence is completed.' : 'This sentence is not completed.'}</span>
          {completed ? (
            <button type="button" onClick={() => setCompleted(false)} className={secondary}>
              Undo complete
            </button>
          ) : (
            <button type="button" disabled={!translation.trim()} onClick={() => setCompleted(true)} className={primary}>
              Complete
            </button>
          )}
        </div>
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="button" disabled={!canSave} onClick={() => onSave(changes)} className={primary}>
          Save
        </button>
      </ModalFooter>
    </>
  )
}

/** A dialog for changing the original, the translation, the comment and the completion of one sentence. Nothing changes until Save. */
export function EditSentenceDialog({ index, sentence, onSave, onClose }: Props) {
  const open = index !== null && sentence !== undefined
  return (
    <Modal open={open} title={index !== null ? `Edit sentence ${index + 1}` : 'Edit sentence'} onClose={onClose}>
      {open && sentence && <EditForm sentence={sentence} onSave={onSave} onClose={onClose} />}
    </Modal>
  )
}

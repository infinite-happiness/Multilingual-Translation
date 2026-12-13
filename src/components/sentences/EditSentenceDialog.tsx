import { useState, type MouseEvent } from 'react'
import { Modal, ModalBody, ModalFooter } from '../Modal'
import { Sentence } from './Sentence'
import { useSentenceActions } from './useSentenceActions'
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

interface FormProps {
  index: number
  sentence: SentenceItem
  actions: ReturnType<typeof useSentenceActions>
  onSave: (changes: SentenceChanges) => void
  onClose: () => void
}

const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'

// A footer button must not take the focus from the original while it is edited: ending the edit resizes the dialog, which would move
// the button away before the click reaches it.
const keepFocus = (e: MouseEvent) => e.preventDefault()

// Lives inside the modal, which only mounts its content while it is open, so the draft starts with the current values every time.
function EditForm({ index, sentence, actions, onSave, onClose }: FormProps) {
  // The values as changed in the dialog. They reach the sentence only through Save.
  const [values, setValues] = useState({
    original: sentence.original,
    translation: sentence.translation,
    comment: sentence.comment ?? '',
    completed: sentence.completed,
  })
  // The text of the original while its inline edit is open, so Save includes it before the edit has ended.
  const [typedOriginal, setTypedOriginal] = useState<string | null>(null)
  const change = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }))
  const original = typedOriginal?.trim() || values.original

  // Values are compared trimmed, so whitespace that was already there does not count as a change.
  const changes: SentenceChanges = {}
  if (original.trim() !== sentence.original.trim()) changes.original = original.trim()
  if (values.translation.trim() !== sentence.translation.trim()) changes.translation = values.translation.trim()
  if (values.comment.trim() !== (sentence.comment ?? '').trim()) changes.comment = values.comment.trim()
  if (values.completed !== sentence.completed) changes.completed = values.completed

  // The final text only lists translated sentences, so a sentence needs both an original and a translation.
  const canSave = original.trim() !== '' && values.translation.trim() !== '' && Object.keys(changes).length > 0

  // Enter in the translation completes the sentence if needed, saves and closes. The completion is added here, because the new value of
  // `values.completed` is not known yet when this is called.
  const saveCompleted = () => {
    const next: SentenceChanges = { ...changes }
    if (sentence.completed) delete next.completed
    else next.completed = true
    if (Object.keys(next).length > 0) onSave(next)
    else onClose()
  }

  return (
    <>
      <ModalBody>
        <Sentence
          number={index + 1}
          text={values.original}
          expanded={{
            translation: values.translation,
            completed: values.completed,
            promptCopied: actions.copied === index + 1,
            onTranslationChange: (_, translation) => change({ translation }),
            onOriginalChange: (_, next) => change({ original: next }),
            onOriginalEdit: setTypedOriginal,
            onCompletedChange: (_, completed) => change({ completed }),
            onEnterComplete: saveCompleted,
            comment: values.comment,
            onCommentChange: (_, comment) => change({ comment }),
            onCopyPrompt: actions.copyPrompt,
            onWordClick: actions.openWord,
            originalTone: actions.originalTone,
          }}
        />
      </ModalBody>
      <ModalFooter>
        <button type="button" onMouseDown={keepFocus} onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="button" disabled={!canSave} onMouseDown={keepFocus} onClick={() => onSave(changes)} className={primary}>
          Save
        </button>
      </ModalFooter>
    </>
  )
}

/**
 * A dialog that shows one sentence the way the Translation step does. Changes to the sentence are applied by Save; words added to
 * a dictionary from it are stored right away.
 */
export function EditSentenceDialog({ index, sentence, onSave, onClose }: Props) {
  const actions = useSentenceActions()
  const open = index !== null && sentence !== undefined

  return (
    <>
      <Modal open={open} wide title={index !== null ? `Edit sentence ${index + 1}` : 'Edit sentence'} onClose={onClose}>
        {index !== null && sentence && <EditForm index={index} sentence={sentence} actions={actions} onSave={onSave} onClose={onClose} />}
      </Modal>
      {/* Beside the modal rather than inside it, so closing one of these dialogs does not close the sentence too. */}
      {actions.dialogs}
    </>
  )
}

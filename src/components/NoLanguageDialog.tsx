import { Modal, ModalBody, ModalFooter } from './Modal'

interface Props {
  open: boolean
  /** Takes the user to the step where the language is chosen. */
  onChoose: () => void
  onClose: () => void
}

const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink)'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'

/** Shown when a prompt is copied before the language to translate into is chosen, since the prompt names that language. */
export function NoLanguageDialog({ open, onChoose, onClose }: Props) {
  return (
    <Modal open={open} title="No language selected" onClose={onClose}>
      <ModalBody>
        <p className="text-sm leading-relaxed text-(--muted)">The prompt names the language to translate into. Choose the language first, so the prompt is complete.</p>
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="button" onClick={onChoose} className={primary}>
          Choose language
        </button>
      </ModalFooter>
    </Modal>
  )
}

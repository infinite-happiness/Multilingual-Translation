import { useStore } from '../store/useStore'
import { focusOpenStep } from '../lib/scroll'
import { Modal, ModalBody, ModalFooter } from './Modal'

interface Props {
  open: boolean
  onClose: () => void
}

const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink)'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'

/** Shown when a prompt is copied before the language to translate into is chosen, since the prompt names that language. */
export function NoLanguageDialog({ open, onClose }: Props) {
  const openStep = useStore((s) => s.openStep)

  // Opens the Languages step, which is the one that has to be filled in.
  const chooseLanguage = () => {
    onClose()
    openStep('language')
    focusOpenStep()
  }

  return (
    <Modal open={open} title="No language selected" onClose={onClose}>
      <ModalBody>
        <p className="text-sm leading-relaxed text-(--muted)">The prompt names the language to translate into. Choose the language first, so the prompt is complete.</p>
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="button" onClick={chooseLanguage} className={primary}>
          Choose language
        </button>
      </ModalFooter>
    </Modal>
  )
}

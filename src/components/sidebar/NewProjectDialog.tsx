import { Modal, ModalBody, ModalFooter } from '../Modal'

interface Props {
  open: boolean
  /** Whether the project has changes that are not in a file. */
  unsaved: boolean
  /** Saves the project to a file; resolves to whether it was saved. */
  onSave: () => Promise<boolean>
  /** Empties the project. */
  onStart: () => void
  onClose: () => void
}

const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink)'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'
const danger = 'rounded-md bg-(--tone-red) px-4 py-2 text-sm font-medium text-(--bg)'

/** Asks before everything is emptied for a new project, and offers to save the project to a file first when it has unsaved changes. */
export function NewProjectDialog({ open, unsaved, onSave, onStart, onClose }: Props) {
  // Starting only goes on once the project is saved, so closing the file dialog keeps everything as it is.
  const saveAndStart = async () => {
    if (await onSave()) onStart()
  }

  return (
    <Modal open={open} title={unsaved ? 'Save changes first?' : 'Start a new project?'} onClose={onClose}>
      <ModalBody>
        <p className="text-sm leading-relaxed text-(--muted)">
          {unsaved
            ? 'This project has changes that are not saved to a file. Starting a new project empties this browser: all translations, folders and dictionaries.'
            : 'Starting a new project empties this browser: all translations, folders and dictionaries. What you saved to a project file stays in that file.'}
        </p>
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="button" onClick={onStart} className={danger}>
          {unsaved ? 'Don’t save' : 'Start new project'}
        </button>
        {unsaved && (
          <button type="button" onClick={() => void saveAndStart()} className={primary}>
            Save and start new project
          </button>
        )}
      </ModalFooter>
    </Modal>
  )
}

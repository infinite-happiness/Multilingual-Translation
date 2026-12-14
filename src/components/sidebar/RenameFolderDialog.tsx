import { useState } from 'react'
import { folderNameTaken } from '../../store/useStore'
import { Modal, ModalBody, ModalFooter } from '../Modal'

interface Props {
  /** The folder being renamed; null while the dialog is closed. */
  name: string | null
  folders: string[]
  onRename: (name: string, newName: string) => void
  onClose: () => void
}

/** A dialog for giving a folder a new name. */
export function RenameFolderDialog({ name, folders, onRename, onClose }: Props) {
  return (
    <Modal open={name !== null} title="Rename folder" onClose={onClose}>
      {name !== null && <RenameForm name={name} folders={folders} onRename={onRename} onClose={onClose} />}
    </Modal>
  )
}

// The content of the dialog, mounted each time it opens, so the input starts with the current name.
function RenameForm({ name, folders, onRename, onClose }: Props & { name: string }) {
  const [value, setValue] = useState(name)
  const next = value.trim()
  const taken = folderNameTaken(folders, name, next)
  const canSave = !!next && !taken
  const save = () => {
    if (!canSave) return
    onRename(name, next)
    onClose()
  }

  return (
    <>
      <ModalBody>
        <label className="block text-sm font-medium" htmlFor="folder-name">
          Folder name
        </label>
        <input
          id="folder-name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          className="w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 text-sm outline-none focus:border-(--accent)"
        />
        {taken && (
          <p role="alert" className="text-sm text-(--tone-red)">
            There is already a folder named “{next}”.
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className="rounded-md border border-(--line) px-4 py-2 text-sm text-(--muted) hover:text-(--text)">
          Cancel
        </button>
        <button type="button" onClick={save} disabled={!canSave} className="rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40">
          Save
        </button>
      </ModalFooter>
    </>
  )
}

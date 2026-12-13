import { useRef, useState } from 'react'
import { hasContent } from '../../features/transfer/export'
import type { ExportFile } from '../../features/transfer/format'
import { hasIssues, parseExport, type ImportIssues } from '../../features/transfer/parse'
import { chooseFileToOpen, type FileTarget } from '../../lib/download'
import { openProject, saveProject, useProjectFile } from '../../storage/projectFile'
import { useStore } from '../../store/useStore'
import { Modal, ModalBody, ModalFooter } from '../Modal'
import { IssueList } from './ImportDialog'
import { primaryButton, secondaryButton } from './styles'

const dangerButton = 'rounded-md bg-(--tone-red) px-4 py-2 text-sm font-medium text-(--bg)'

/** A project file that was read and waits for the answers of the user before it replaces the project. */
interface Pending {
  name: string
  content: ExportFile
  /** The file when the browser gives access to it, which makes it the file that Save project writes to. */
  target?: FileTarget
}

type Dialog = { kind: 'error'; name: string; message: string } | { kind: 'issues'; pending: Pending; issues: ImportIssues } | { kind: 'save'; pending: Pending }

/**
 * Opening a project starts with the browser's file dialog, and the project is replaced by the file once the user has answered what
 * the file needs asked: whether to go on with a file that does not match the current format, and whether to save the changes
 * that would be lost. Call `pick` when the user clicks Open project, put `element` somewhere in the page, and `onOpened` is
 * called when the project has been replaced.
 */
export function useOpenProject(onOpened: () => void) {
  const input = useRef<HTMLInputElement>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)

  const replace = async (pending: Pending) => {
    setDialog(null)
    await openProject(pending.content, pending.target)
    onOpened()
  }

  // Goes on to the next question, and replaces the project once there is none left.
  const proceed = (pending: Pending, issues: ImportIssues | undefined, issuesAnswered: boolean) => {
    if (!issuesAnswered && issues && hasIssues(issues)) setDialog({ kind: 'issues', pending, issues })
    else if (useProjectFile.getState().unsaved && hasContent(useStore.getState())) setDialog({ kind: 'save', pending })
    else void replace(pending)
  }

  const read = async (file: File, target?: FileTarget) => {
    try {
      const { file: content, issues } = parseExport(await file.text(), file.lastModified)
      proceed({ name: file.name, content, target }, issues, false)
    } catch (error) {
      setDialog({ kind: 'error', name: file.name, message: error instanceof Error ? error.message : 'This file could not be read.' })
    }
  }

  const pick = async () => {
    const opened = await chooseFileToOpen()
    // Null means that the user closed the file dialog. Undefined means that the browser has none, so the file input is used.
    if (opened === null) return
    if (opened) await read(opened.file, opened.target)
    else input.current?.click()
  }

  const saveAndOpen = async (pending: Pending) => {
    if (await saveProject()) await replace(pending)
  }

  const close = () => setDialog(null)

  const element = (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Clearing the input makes it possible to choose the same file again, for example after it was changed.
          e.target.value = ''
          if (file) void read(file)
        }}
      />
      {dialog?.kind === 'error' && (
        <Modal open title="Cannot open the file" onClose={close}>
          <ModalBody>
            <p role="alert" className="text-sm leading-relaxed text-(--tone-red)">
              The file “{dialog.name}” cannot be opened. {dialog.message}
            </p>
          </ModalBody>
          <ModalFooter>
            <button type="button" onClick={close} className={secondaryButton}>
              Close
            </button>
          </ModalFooter>
        </Modal>
      )}
      {dialog?.kind === 'issues' && (
        <Modal open title="Open project" onClose={close} wide>
          <ModalBody>
            <p className="text-sm leading-relaxed">
              {dialog.issues.newer
                ? 'This file was made by a newer version of the app, so parts of it may not be understood.'
                : 'This file does not match the current format, probably because it was made by an older version of the app.'}{' '}
              What is missing is opened as empty values, and what cannot be opened is left out.
            </p>
            <IssueList title="Missing from the file" items={dialog.issues.missing} />
            <IssueList title="In the file but not opened" items={dialog.issues.ignored} />
          </ModalBody>
          <ModalFooter>
            <button type="button" onClick={close} className={secondaryButton}>
              Cancel
            </button>
            <button type="button" onClick={() => proceed(dialog.pending, undefined, true)} className={primaryButton}>
              Open anyway
            </button>
          </ModalFooter>
        </Modal>
      )}
      {dialog?.kind === 'save' && (
        <Modal open title="Save changes first?" onClose={close}>
          <ModalBody>
            <p className="text-sm leading-relaxed text-(--muted)">
              This project has changes that are not saved to a file. Opening “{dialog.pending.name}” replaces all translations, folders and dictionaries in this browser.
            </p>
          </ModalBody>
          <ModalFooter>
            <button type="button" onClick={close} className={secondaryButton}>
              Cancel
            </button>
            <button type="button" onClick={() => void replace(dialog.pending)} className={dangerButton}>
              Don’t save
            </button>
            <button type="button" onClick={() => void saveAndOpen(dialog.pending)} className={primaryButton}>
              Save and open
            </button>
          </ModalFooter>
        </Modal>
      )}
    </>
  )

  return { pick: () => void pick(), element }
}

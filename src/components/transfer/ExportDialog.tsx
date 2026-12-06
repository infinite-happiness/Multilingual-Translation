import { useMemo, useState } from 'react'
import { createExport, serializeExport } from '../../features/transfer/export'
import { exportFileName } from '../../features/transfer/fileName'
import { allState, exportTree, selectAll, selectNone, toExportSelection, type TreeData, type TreeSelection } from '../../features/transfer/selection'
import { saveTextAs } from '../../lib/download'
import { plural } from '../../lib/plural'
import { useStore } from '../../store/useStore'
import { Modal, ModalBody, ModalFooter } from '../Modal'
import { SelectionTree } from './SelectionTree'
import { primaryButton, secondaryButton } from './styles'

/** What is ticked when the dialog opens: one translation, or one folder with its translations. Without it everything is ticked. */
export type Preselect = { kind: 'translation'; id: string } | { kind: 'folder'; name: string }

interface Props {
  open: boolean
  onClose: () => void
  preselect?: Preselect
}

/** Lets the user choose folders, translations and dictionaries and saves them as a file. */
export function ExportDialog({ open, onClose, preselect }: Props) {
  return (
    <Modal open={open} title="Export" onClose={onClose}>
      <ExportForm onClose={onClose} preselect={preselect} />
    </Modal>
  )
}

function initialSelection(data: TreeData, preselect?: Preselect): TreeSelection {
  if (!preselect) return selectAll(data)
  if (preselect.kind === 'translation') return { ...selectNone(), items: new Set([preselect.id]) }
  const folder = data.folders.find((f) => f.name === preselect.name)
  return { ...selectNone(), folders: new Set([preselect.name]), items: new Set(folder?.items.map((item) => item.id)) }
}

function ExportForm({ onClose, preselect }: { onClose: () => void; preselect?: Preselect }) {
  const folders = useStore((s) => s.folders)
  const history = useStore((s) => s.history)
  const dictionaries = useStore((s) => s.dictionaries)
  const data = useMemo(() => exportTree({ folders, history, dictionaries }), [folders, history, dictionaries])

  const [selection, setSelection] = useState(() => initialSelection(data, preselect))
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')
  const [done, setDone] = useState<{ translations: number; dictionaries: number; name?: string } | null>(null)

  const nothing = allState(data, selection) === 'none'

  const exportFile = async () => {
    setSaving(true)
    setProblem('')
    try {
      const file = createExport(useStore.getState(), toExportSelection(data, selection))
      // The browser only opens its file dialog for something the user just did, so nothing may be awaited before this call.
      const saved = await saveTextAs(exportFileName(data, selection), serializeExport(file))
      if (saved) setDone({ translations: file.translations.length, dictionaries: Object.keys(file.dictionaries).length, name: saved.name })
    } catch {
      setProblem('The file could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  if (done) {
    return (
      <>
        <ModalBody>
          <p className="text-sm leading-relaxed">
            Exported {plural(done.translations, 'translation', 'translations')} and {plural(done.dictionaries, 'dictionary', 'dictionaries')}
            {done.name ? (
              <>
                {' '}
                to <strong>{done.name}</strong>
              </>
            ) : null}
            .
          </p>
          {!done.name && (
            <p className="text-sm leading-relaxed text-(--muted)">
              The file was handed to your browser, which either saves it in your downloads folder or asks where to put it.
            </p>
          )}
        </ModalBody>
        <ModalFooter>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Close
          </button>
        </ModalFooter>
      </>
    )
  }

  return (
    <>
      <ModalBody>
        <p className="text-sm leading-relaxed text-(--muted)">
          Choose what goes into the file. It keeps your translations, folders and dictionaries, so that you can import them again later.
        </p>
        <SelectionTree data={data} selection={selection} onChange={setSelection} />
        {problem && (
          <p role="alert" className="text-sm text-(--tone-red)">
            {problem}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <p className="mr-auto self-center text-sm text-(--muted)" aria-live="polite">
          {plural(selection.items.size, 'translation', 'translations')}, {plural(selection.dictionaries.size, 'dictionary', 'dictionaries')}
        </p>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancel
        </button>
        <button type="button" onClick={exportFile} disabled={nothing || saving} className={primaryButton}>
          Export
        </button>
      </ModalFooter>
    </>
  )
}

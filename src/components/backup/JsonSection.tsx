import { useState } from 'react'
import { hasContent } from '../../features/transfer/export'
import { plural } from '../../lib/plural'
import { saveProject, useProjectFile, useUnsaved } from '../../storage/projectFile'
import { useStore } from '../../store/useStore'
import { ExportFolderIcon, ExportIcon, SaveIcon } from '../ActionIcons'
import { ExportDialog, type Preselect } from '../transfer/ExportDialog'
import { ActionTable, type ActionRow } from './ActionTable'

/** The Backup step's tools for saving folders and translations to a JSON file, which can be imported again later. */
export function JsonSection() {
  const [exporting, setExporting] = useState<Preselect | null>(null)
  const canSave = useStore((s) => hasContent(s))
  const draftId = useStore((s) => s.draft.id)
  const folder = useStore((s) => s.draft.folder)
  // A draft is only exported once it is listed, which happens when its title is confirmed.
  const listed = useStore((s) => s.history.some((h) => h.id === s.draft.id))
  const folderExists = useStore((s) => s.folders.includes(s.draft.folder))
  const folderSize = useStore((s) => s.history.filter((h) => h.folder === s.draft.folder).length)
  const projectName = useProjectFile((s) => s.fileName)
  const unsaved = useUnsaved()

  const rows: ActionRow[] = [
    {
      id: 'export-translation',
      icon: <ExportIcon />,
      label: 'Export translation',
      description: listed
        ? 'Opens the export dialog with this translation ticked. You can tick more translations or dictionaries before saving the file.'
        : 'Available once the translation has a title. Opens the export dialog with this translation ticked.',
      onClick: () => setExporting({ kind: 'translation', id: draftId }),
      disabled: !listed,
    },
    {
      id: 'export-folder',
      icon: <ExportFolderIcon />,
      label: 'Export folder',
      description: folderExists
        ? `Opens the export dialog with the folder “${folder}” and its ${plural(folderSize, 'translation', 'translations')} ticked.`
        : 'Available when this translation is in a folder. Opens the export dialog with the folder and all its translations ticked.',
      onClick: () => setExporting({ kind: 'folder', name: folder }),
      disabled: !folderExists,
    },
    {
      id: 'save',
      icon: (
        <span className={unsaved ? 'text-(--tone-orange)' : undefined}>
          <SaveIcon />
        </span>
      ),
      label: 'Save',
      description: (
        <>
          {projectName ? `Saves everything to ${projectName}.` : 'Saves everything (all folders, translations and dictionaries) to a file that you choose the first time.'}
          {unsaved && <span className="block text-(--tone-orange)">There are changes that are not saved to a file yet.</span>}
        </>
      ),
      onClick: () => void saveProject(),
      disabled: !canSave,
    },
  ]

  return (
    <section className="space-y-3">
      <h3 className="font-medium">JSON</h3>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Back up your folders and translations to a file. These tools are also in the sidebar.
      </p>
      <ActionTable rows={rows} />
      <ExportDialog open={exporting !== null} onClose={() => setExporting(null)} preselect={exporting ?? undefined} />
    </section>
  )
}

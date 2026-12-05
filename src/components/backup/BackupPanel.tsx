import { useState } from 'react'
import { hasContent } from '../../features/transfer/export'
import { saveProject, saveProjectAs, useProjectFile, useUnsaved } from '../../storage/projectFile'
import { useStore } from '../../store/useStore'
import { ExportDialog } from '../transfer/ExportDialog'
import { primaryButton, secondaryButton } from '../transfer/styles'
import { useImport } from '../transfer/useImport'

/** Explanation and the Save project, Save project as, Export and Import buttons of the Backup step. */
export function BackupPanel() {
  const [exportOpen, setExportOpen] = useState(false)
  const importer = useImport()
  const canExport = useStore((s) => hasContent(s))
  const projectName = useProjectFile((s) => s.fileName)
  const unsaved = useUnsaved()

  return (
    <div className="space-y-4">
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Everything you create here is stored only in this browser. Clearing the browser data, using a private window, or switching browser or
        computer removes it. Save your whole project to a file and keep it somewhere safe. Export lets you choose what goes into the file.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void saveProject()} disabled={!canExport} className={primaryButton}>
          Save project
        </button>
        <button type="button" onClick={() => void saveProjectAs()} disabled={!canExport} className={secondaryButton + ' disabled:opacity-40'}>
          Save project as…
        </button>
        <button type="button" onClick={() => setExportOpen(true)} disabled={!canExport} className={secondaryButton + ' disabled:opacity-40'}>
          Export
        </button>
        <button type="button" onClick={importer.pick} className={secondaryButton}>
          Import
        </button>
      </div>
      {unsaved && <p className="text-sm text-(--tone-orange)">There are changes that are not saved to a file yet.</p>}
      {projectName && <p className="text-sm text-(--muted)">Save project writes to {projectName}.</p>}
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} />
      {importer.element}
    </div>
  )
}

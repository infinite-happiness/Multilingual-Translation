import { useState } from 'react'
import { hasContent } from '../../features/transfer/export'
import { useStore } from '../../store/useStore'
import { ExportDialog } from '../transfer/ExportDialog'
import { ImportDialog } from '../transfer/ImportDialog'
import { primaryButton, secondaryButton } from '../transfer/styles'

/** Explanation and the Export and Import buttons of the Backup step. */
export function BackupPanel() {
  const [exportOpen, setExportOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const canExport = useStore((s) => hasContent(s))

  return (
    <div className="space-y-4">
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Everything you create here is stored only in this browser. Clearing the browser data, using a private window, or switching browser or
        computer removes it. Export your translations and dictionaries to a file and keep it somewhere safe.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setExportOpen(true)} disabled={!canExport} className={primaryButton}>
          Export
        </button>
        <button type="button" onClick={() => setImportOpen(true)} className={secondaryButton}>
          Import
        </button>
      </div>
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  )
}

import { hasContent } from '../../features/transfer/export'
import { saveProject, useProjectFile, useUnsaved } from '../../storage/projectFile'
import { useStore } from '../../store/useStore'

/**
 * The save icon of the sticky bar: the same button as the unsaved save icon of the sidebar, but shown only while there are
 * unsaved changes and something to save, so it is gone when everything is saved. `data-bar-extra` lets the bar tell it apart
 * from the step's own buttons.
 */
export function StepSaveButton() {
  const unsaved = useUnsaved()
  const projectName = useProjectFile((s) => s.fileName)
  const hasSomethingToSave = useStore((s) => hasContent({ folders: s.folders, history: s.history, dictionaries: s.dictionaries }))
  if (!unsaved || !hasSomethingToSave) return null
  return (
    <button
      type="button"
      data-bar-extra
      onClick={() => void saveProject()}
      aria-label="Save project, there are unsaved changes"
      title={`${projectName ? `Save project to ${projectName}` : 'Save project'} (unsaved changes)`}
      className="grid size-9 shrink-0 place-items-center rounded-md border border-(--tone-orange) text-(--tone-orange) hover:bg-(--raised)"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
        <path d="M17 21v-8H7v8M7 3v5h8" />
      </svg>
    </button>
  )
}

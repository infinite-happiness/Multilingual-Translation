import { SaveIcon } from '../ActionIcons'
import { hasContent } from '../../features/transfer/export'
import { saveProject, useProjectFile, useUnsaved } from '../../storage/projectFile'
import { useStore } from '../../store/useStore'

/**
 * The save icon of the sticky bar: shown, in the color of the unsaved sidebar icon, only while there are unsaved changes
 * and something to save, so it is gone when everything is saved. `data-save` lets the bar tell it apart from the step's buttons.
 */
export function StepSaveButton() {
  const unsaved = useUnsaved()
  const projectName = useProjectFile((s) => s.fileName)
  const hasSomethingToSave = useStore((s) => hasContent({ folders: s.folders, history: s.history, dictionaries: s.dictionaries }))
  if (!unsaved || !hasSomethingToSave) return null
  return (
    <button
      type="button"
      data-save
      onClick={() => void saveProject()}
      aria-label="Save project, there are unsaved changes"
      title={`${projectName ? `Save project to ${projectName}` : 'Save project'} (unsaved changes)`}
      className="grid shrink-0 place-items-center rounded-md border border-(--tone-orange) text-(--tone-orange) hover:bg-(--raised) max-md:size-9 md:w-10"
    >
      <SaveIcon />
    </button>
  )
}

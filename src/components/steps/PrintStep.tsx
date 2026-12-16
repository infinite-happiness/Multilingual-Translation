import { useStore } from '../../store/useStore'
import { printConflicts } from '../../features/translation/folderSharing'
import { PRINT_SCOPES } from '../../features/translation/print'
import { Checkbox } from '../transfer/Checkbox'
import { ShareWithFolder } from './ShareWithFolder'

/** Where the translations are prepared as a document for printing. Every change is saved as it is made. */
export function PrintStep() {
  const { draft, history, setPrint, setUseFolderPrint } = useStore()
  const { folder, print, useFolderPrint } = draft
  // A translation without a folder can only be printed on its own.
  const scope = folder ? print.scope : 'translation'
  const members = history.filter((h) => h.folder === folder)

  const togglePicked = (id: string) =>
    setPrint({ ...print, picked: print.picked.includes(id) ? print.picked.filter((picked) => picked !== id) : [...print.picked, id] })

  return (
    <div className="space-y-4">
      {folder && (
        <ShareWithFolder
          label="Use for the whole folder"
          hint="Every translation in the folder uses these print settings."
          checked={useFolderPrint}
          onChange={setUseFolderPrint}
          conflicts={useFolderPrint ? [] : printConflicts(history, draft)}
          step="print"
        />
      )}

      <fieldset className="space-y-2 text-sm">
        <legend className="mb-2 font-medium">Texts in the document</legend>
        {PRINT_SCOPES.map((option) => (
          <label key={option.scope} className="flex items-center gap-2">
            <input
              type="radio"
              name="print-scope"
              checked={scope === option.scope}
              disabled={!folder && option.scope !== 'translation'}
              onChange={() => setPrint({ ...print, scope: option.scope })}
              className="size-4 accent-(--accent)"
            />
            {option.label}
          </label>
        ))}
        {!folder && <p className="text-(--muted)">This translation is not in a folder.</p>}
      </fieldset>

      {scope === 'picked' && (
        <div className="max-w-prose rounded-md border border-(--line) p-2">
          {members.map((entry) => (
            <Checkbox
              key={entry.id}
              state={print.picked.includes(entry.id) ? 'all' : 'none'}
              label={entry.title}
              onChange={() => togglePicked(entry.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

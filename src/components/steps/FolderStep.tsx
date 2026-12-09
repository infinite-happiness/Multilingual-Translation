import { useEffect, useState } from 'react'
import { useStore } from '../../store/useStore'
import { titleTaken } from '../../features/translation/titles'
import { focusOpenStep } from '../../lib/scroll'
import { CheckIcon } from './BarIcons'
import { BarButton, StepActions } from './StepBar'

export function FolderStep() {
  const { folders, draft, history, confirmFolder } = useStore()
  const [value, setValue] = useState(draft.folder)
  const [error, setError] = useState('')
  // The input shows the folder of the translation, also when another translation is opened or the folder changes elsewhere.
  useEffect(() => {
    setValue(draft.folder)
  }, [draft.folder])
  // Completes the step with the chosen folder (an empty name means no folder), then moves on to the step that opens next.
  // A folder that already has a translation with the title of this one is refused.
  const choose = (name: string) => {
    // The input shows the chosen folder, also when the choice is refused below.
    setValue(name)
    if (titleTaken(history, draft.id, name, draft.title)) {
      setError(
        name
          ? `The folder “${name}” already has a translation titled “${draft.title}”. Choose another folder or change the title.`
          : `A translation that is not in a folder is already titled “${draft.title}”. Choose a folder or change the title.`,
      )
      return
    }
    setError('')
    confirmFolder(name)
    focusOpenStep()
  }
  const create = () => value.trim() && choose(value.trim())
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${active ? 'border-(--accent) text-(--accent)' : 'border-(--line) text-(--muted) hover:text-(--text)'}`

  return (
    <div className="space-y-3">
      <label className="block font-medium" htmlFor="folder">
        Folder
      </label>
      <p id="folder-description" className="max-w-prose text-sm leading-relaxed text-(--muted)">
        A folder is for example the book name if you're translating a chapter or discourse. Create a new folder, click an existing one, or click <strong>No folder</strong>.
      </p>
      <div className="flex gap-2">
        <input
          id="folder"
          aria-describedby="folder-description"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          className="min-w-0 flex-1 rounded-md border border-(--line) bg-(--bg) px-3 py-2 outline-none focus:border-(--accent)"
        />
        <button type="button" onClick={create} disabled={!value.trim()} className="shrink-0 rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40">
          Use this folder
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {folders.map((f) => (
          <button key={f} type="button" onClick={() => choose(f)} className={chip(draft.folder === f)}>
            {f}
          </button>
        ))}
        {/* "No folder" only counts as chosen once this step has been completed. */}
        <button type="button" onClick={() => choose('')} className={chip(draft.done.includes('folder') && !draft.folder)}>
          No folder
        </button>
      </div>
      {error && (
        <p role="alert" className="max-w-prose text-sm text-(--tone-red)">
          {error}
        </p>
      )}
      {/* Done uses the folder in the input; an empty input means no folder. */}
      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={() => choose(value.trim())} />} />
    </div>
  )
}

import { type FocusEvent } from 'react'
import { useStore } from '../../store/useStore'
import type { Publishing } from '../../features/translation/publishing'
import { publishingConflicts } from '../../features/translation/folderSharing'
import { titleTaken } from '../../features/translation/titles'
import { focusOpenStep } from '../../lib/scroll'
import { useStepState } from '../../lib/viewState'
import { SourceUrlButtons } from './SourceUrlButtons'
import { CheckIcon } from './BarIcons'
import { field } from './fieldStyles'
import { PublishingFields } from './PublishingFields'
import { ShareWithFolder } from './ShareWithFolder'
import { BarButton, StepActions } from './StepBar'

export function TitleStep() {
  const { draft, history, folderPublishing, confirmTitle, saveTitle } = useStore()
  // The fields start over when the saved data changes, such as when a translation without a title is named untitled-N on its first save.
  const [value, setValue] = useStepState('title', draft.title, draft.title)
  const [publishing, setPublishing] = useStepState<Publishing>('publishing', draft.publishing, draft.publishing)
  const [useFolder, setUseFolder] = useStepState('useFolder', draft.useFolderPublishing, draft.useFolderPublishing)
  const taken = titleTaken(history, draft.id, draft.folder, value)
  // A folder either shares its publishing data with all its translations or with none. To start sharing, the publishing data of the
  // translations must not differ, and what stops it is shown under the box. Once shared, the data typed here is the shared data.
  const shared = !!draft.folder && !!folderPublishing[draft.folder]
  const conflicts = shared ? [] : publishingConflicts(history, { id: draft.id, title: value.trim() || draft.title, folder: draft.folder, publishing })
  const sharing = shared ? useFolder : useFolder && conflicts.length === 0

  const submit = () => {
    if (taken) return
    // An empty field keeps the title the translation already has.
    confirmTitle(value.trim() || draft.title, publishing, sharing)
    focusOpenStep()
  }
  // Leaving the fields of the step saves them, so nothing is lost when you go on without pressing Done.
  const saveOnLeave = (e: FocusEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null) || taken) return
    const title = value.trim() || draft.title
    setValue(title)
    const publishingFilled = Object.values(publishing).some((text) => text.trim())
    const changed =
      title !== draft.title || sharing !== draft.useFolderPublishing || (Object.keys(publishing) as (keyof Publishing)[]).some((key) => publishing[key] !== draft.publishing[key])
    // A translation with no title and no publishing data has nothing to save yet.
    if (!changed || (!title && !publishingFilled)) return
    saveTitle(title, publishing, sharing)
  }

  return (
    <div onBlur={saveOnLeave} className="space-y-6">
      <div className="space-y-3">
        <label className="block font-medium" htmlFor="title">
          Title
        </label>
        <p id="title-description" className="max-w-prose text-sm leading-relaxed text-(--muted)">
          Name this translation, for example chapter or discourse name
        </p>
        <input
          id="title"
          aria-describedby="title-description"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          aria-invalid={taken}
          className={field}
        />
        {taken && (
          <p role="alert" className="max-w-prose text-sm text-(--tone-red)">
            {draft.folder ? `The folder “${draft.folder}” already has a translation with this title.` : 'A translation that is not in a folder already has this title.'}
          </p>
        )}
      </div>

      <section className="space-y-3">
        <h3 className="font-medium">
          Publishing data <span className="font-normal text-(--muted)">(optional)</span>
        </h3>
        <PublishingFields publishing={publishing} onChange={setPublishing} onEnter={submit} />
        {draft.folder && (
          <ShareWithFolder
            label="Use the same publishing data for all translations in this folder"
            hint={`${draft.folder}: changing it here changes it for every translation in the folder that uses it.`}
            checked={sharing}
            onChange={setUseFolder}
            conflicts={conflicts}
            step="title"
          />
        )}
        {/* The source text URL belongs to the translation itself and is not part of the data shared with the folder, so it comes after the box. */}
        <div className="text-sm text-(--muted)">
          <label htmlFor="publishing-sourceUrl">Source text URL</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              id="publishing-sourceUrl"
              value={publishing.sourceUrl}
              onChange={(e) => setPublishing({ ...publishing, sourceUrl: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              className="min-w-0 flex-1 rounded-md border border-(--line) bg-(--bg) px-3 py-2 text-(--text) outline-none focus:border-(--accent)"
            />
            <SourceUrlButtons value={publishing.sourceUrl} />
          </div>
          <p className="mt-1">For example a web address or a local path.</p>
        </div>
      </section>

      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={submit} disabled={taken} />} />
    </div>
  )
}

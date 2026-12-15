import { type FocusEvent } from 'react'
import { useStore } from '../../store/useStore'
import { PUBLISHING_VALUE_FIELDS, type Publishing } from '../../features/translation/publishing'
import { titleTaken } from '../../features/translation/titles'
import { focusOpenStep } from '../../lib/scroll'
import { useStepState } from '../../lib/viewState'
import { SourceUrlButtons } from './SourceUrlButtons'
import { CheckIcon } from './BarIcons'
import { BarButton, StepActions } from './StepBar'

const field = 'w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 outline-none focus:border-(--accent)'
const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 text-sm ${active ? 'border-(--accent) text-(--accent)' : 'border-(--line) text-(--muted) hover:text-(--text)'}`

export function TitleStep() {
  const { draft, history, publishingValues, confirmTitle, saveTitle } = useStore()
  // The fields start over when the saved data changes, such as when a translation without a title is named untitled-N on its first save.
  const [value, setValue] = useStepState('title', draft.title, draft.title)
  const [publishing, setPublishing] = useStepState<Publishing>('publishing', draft.publishing, draft.publishing)
  const [useFolder, setUseFolder] = useStepState('useFolder', draft.useFolderPublishing, draft.useFolderPublishing)
  const taken = titleTaken(history, draft.id, draft.folder, value)

  const submit = () => {
    if (taken) return
    // An empty field keeps the title the translation already has.
    confirmTitle(value.trim() || draft.title, publishing, useFolder)
    focusOpenStep()
  }
  // Leaving the fields of the step saves them, so nothing is lost when you go on without pressing Done.
  const saveOnLeave = (e: FocusEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null) || taken) return
    const title = value.trim() || draft.title
    setValue(title)
    const publishingFilled = Object.values(publishing).some((text) => text.trim())
    const changed =
      title !== draft.title || useFolder !== draft.useFolderPublishing || (Object.keys(publishing) as (keyof Publishing)[]).some((key) => publishing[key] !== draft.publishing[key])
    // A translation with no title and no publishing data has nothing to save yet.
    if (!changed || (!title && !publishingFilled)) return
    saveTitle(title, publishing, useFolder)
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
        {PUBLISHING_VALUE_FIELDS.map(({ key, label }) => (
          <div key={key}>
            <label htmlFor={`publishing-${key}`} className="block text-sm text-(--muted)">
              {label}
            </label>
            <input
              id={`publishing-${key}`}
              value={publishing[key]}
              onChange={(e) => setPublishing({ ...publishing, [key]: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              className={`${field} mt-1 block text-(--text)`}
            />
            {/* The values that other translations and folders already have, so they can be filled in with a click. */}
            {publishingValues[key].length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {publishingValues[key].map((option) => (
                  <button key={option} type="button" onClick={() => setPublishing({ ...publishing, [key]: option })} className={chip(publishing[key] === option)}>
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div>
          <label htmlFor="publishing-notes" className="block text-sm text-(--muted)">
            Notes
          </label>
          <textarea
            id="publishing-notes"
            rows={1}
            value={publishing.notes}
            onChange={(e) => setPublishing({ ...publishing, notes: e.target.value })}
            className={`${field} mt-1 block field-sizing-content resize-none text-(--text)`}
          />
        </div>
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
        {draft.folder && (
          <label className="flex max-w-prose items-start gap-2 text-sm">
            <input type="checkbox" checked={useFolder} onChange={(e) => setUseFolder(e.target.checked)} className="mt-0.5 size-4 accent-(--accent)" />
            <span>
              Use the same publishing data for all translations in this folder
              <span className="block text-(--muted)">{draft.folder}: changing it here changes it for every translation in the folder that uses it.</span>
            </span>
          </label>
        )}
      </section>

      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={submit} disabled={taken} />} />
    </div>
  )
}

import { useState } from 'react'
import { folderNameTaken, useStore, type SourceLanguage } from '../../store/useStore'
import { emptyPublishing, type Publishing } from '../../features/translation/publishing'
import { field } from '../steps/fieldStyles'
import { LanguageFields } from '../steps/LanguageFields'
import { PublishingFields } from '../steps/PublishingFields'
import { Modal, ModalBody, ModalFooter } from '../Modal'

interface Props {
  /** The folder being edited; null while the dialog is closed. */
  name: string | null
  onClose: () => void
}

// The box around each section of the dialog. The background is at half strength, so that hovering a button inside still shows.
const box = 'rounded-lg border border-(--line) bg-(--raised)/50 p-4'

/** A dialog for changing the name of a folder, and the languages and publishing data that all its translations share. */
export function EditFolderDialog({ name, onClose }: Props) {
  // A folder has shared languages or publishing data exactly when all its translations use them, and only then are they edited here.
  // The extra room is for those fields.
  const shares = useStore((s) => name !== null && (!!s.folderLanguages[name] || !!s.folderPublishing[name]))
  return (
    <Modal open={name !== null} title="Edit folder" onClose={onClose} wide={shares}>
      {name !== null && <EditForm name={name} onClose={onClose} />}
    </Modal>
  )
}

// The content of the dialog, mounted each time it opens, so the fields start with what the folder has now.
function EditForm({ name, onClose }: { name: string; onClose: () => void }) {
  const { folders, folderLanguages, folderPublishing, editFolder } = useStore()
  const sharedLanguages = folderLanguages[name]
  const sharedPublishing = folderPublishing[name]
  const [value, setValue] = useState(name)
  const [target, setTarget] = useState(sharedLanguages?.language ?? '')
  const [sources, setSources] = useState<SourceLanguage[]>(sharedLanguages?.sourceLanguages ?? [])
  const [newSource, setNewSource] = useState('')
  const [publishing, setPublishing] = useState<Publishing>(sharedPublishing ?? emptyPublishing())
  const next = value.trim()
  const taken = folderNameTaken(folders, name, next)
  // The Languages step cannot be continued without a target language, so shared languages cannot be saved without one either.
  const missingTarget = !!sharedLanguages && !target.trim()
  const canSave = !!next && !taken && !missingTarget
  const save = () => {
    if (!canSave) return
    // The shared data is saved as it is shown, so a field that is emptied here is emptied for every translation in the folder.
    editFolder(name, {
      name: next,
      languages: sharedLanguages ? { language: target.trim(), sourceLanguages: sources } : undefined,
      publishing: sharedPublishing ? publishing : undefined,
    })
    onClose()
  }

  return (
    <>
      <ModalBody>
        <div className={`space-y-2 ${box}`}>
          <label className="block text-sm font-medium" htmlFor="folder-name">
            Folder name
          </label>
          <input
            id="folder-name"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            className={field}
          />
          {taken && (
            <p role="alert" className="text-sm text-(--tone-red)">
              There is already a folder named “{next}”.
            </p>
          )}
        </div>

        {sharedLanguages && (
          <section className={`space-y-3 ${box}`}>
            <h3 className="font-medium">Languages</h3>
            <p className="max-w-prose text-sm text-(--muted)">All translations in this folder use these languages, so changes are made to every one of them.</p>
            <div className="space-y-6">
              <LanguageFields
                target={target}
                onTarget={setTarget}
                sources={sources}
                onSources={setSources}
                newSource={newSource}
                onNewSource={setNewSource}
                onSubmit={save}
                idPrefix="folder-"
              />
            </div>
            {missingTarget && <p className="text-sm leading-relaxed text-(--muted)">Enter a target language to save</p>}
          </section>
        )}

        {sharedPublishing && (
          <section className={`space-y-3 ${box}`}>
            <h3 className="font-medium">Publishing data</h3>
            <p className="max-w-prose text-sm text-(--muted)">All translations in this folder use this publishing data, so changes are made to every one of them.</p>
            <PublishingFields publishing={publishing} onChange={setPublishing} onEnter={save} idPrefix="folder-publishing" />
          </section>
        )}
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className="rounded-md border border-(--line) px-4 py-2 text-sm text-(--muted) hover:text-(--text)">
          Cancel
        </button>
        <button type="button" onClick={save} disabled={!canSave} className="rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40">
          Save
        </button>
      </ModalFooter>
    </>
  )
}

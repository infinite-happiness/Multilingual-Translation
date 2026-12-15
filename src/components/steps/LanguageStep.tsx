import { useStore, type SourceLanguage } from '../../store/useStore'
import { languageConflicts } from '../../features/translation/folderSharing'
import { focusOpenStep } from '../../lib/scroll'
import { useStepState } from '../../lib/viewState'
import { CheckIcon } from './BarIcons'
import { LanguageFields } from './LanguageFields'
import { ShareWithFolder } from './ShareWithFolder'
import { BarButton, StepActions } from './StepBar'

export function LanguageStep() {
  const { draft, history, folderLanguages, confirmLanguages } = useStore()
  // Both sections are edited as copies and only stored when Done is pressed. A copy starts over when the saved data changes.
  const [target, setTarget] = useStepState('target', draft.language, draft.language)
  const [sources, setSources] = useStepState<SourceLanguage[]>('sources', draft.sourceLanguages, draft.sourceLanguages)
  const [newSource, setNewSource] = useStepState('newSource', '')
  const [useFolder, setUseFolder] = useStepState('useFolder', draft.useFolderLanguages, draft.useFolderLanguages)

  // A folder either shares its languages with all its translations or with none. To start sharing, the languages of the translations
  // must not differ, and what stops it is shown under the box. Once shared, the languages typed here are the shared ones.
  const shared = !!draft.folder && !!folderLanguages[draft.folder]
  const conflicts = shared ? [] : languageConflicts(history, { id: draft.id, title: draft.title, folder: draft.folder, language: target.trim(), sourceLanguages: sources })
  const sharing = shared ? useFolder : useFolder && conflicts.length === 0

  const done = () => {
    confirmLanguages(target.trim(), sources, sharing)
    focusOpenStep()
  }

  return (
    <div className="space-y-6">
      <LanguageFields target={target} onTarget={setTarget} sources={sources} onSources={setSources} newSource={newSource} onNewSource={setNewSource} onSubmit={done} />

      {draft.folder && (
        <ShareWithFolder
          label="Use the same languages for all translations in this folder"
          hint={`${draft.folder}: this step is skipped for the translations in the folder, but it stays available.`}
          checked={sharing}
          onChange={setUseFolder}
          conflicts={conflicts}
          step="language"
        />
      )}

      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={done} disabled={!target.trim()} />} />
      {!target.trim() && <p className="text-sm leading-relaxed text-(--muted)">Enter a target language to continue</p>}
    </div>
  )
}

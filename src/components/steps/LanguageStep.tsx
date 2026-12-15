import { useStore, type SourceLanguage } from '../../store/useStore'
import { focusOpenStep } from '../../lib/scroll'
import { useStepState } from '../../lib/viewState'
import { CheckIcon } from './BarIcons'
import { LanguageFields } from './LanguageFields'
import { BarButton, StepActions } from './StepBar'

export function LanguageStep() {
  const { draft, confirmLanguages } = useStore()
  // Both sections are edited as copies and only stored when Done is pressed. A copy starts over when the saved data changes.
  const [target, setTarget] = useStepState('target', draft.language, draft.language)
  const [sources, setSources] = useStepState<SourceLanguage[]>('sources', draft.sourceLanguages, draft.sourceLanguages)
  const [newSource, setNewSource] = useStepState('newSource', '')
  const [useFolder, setUseFolder] = useStepState('useFolder', draft.useFolderLanguages, draft.useFolderLanguages)

  const done = () => {
    confirmLanguages(target.trim(), sources, useFolder)
    focusOpenStep()
  }

  return (
    <div className="space-y-6">
      <LanguageFields target={target} onTarget={setTarget} sources={sources} onSources={setSources} newSource={newSource} onNewSource={setNewSource} onSubmit={done} />

      {draft.folder && (
        <label className="flex max-w-prose items-start gap-2 text-sm">
          <input type="checkbox" checked={useFolder} onChange={(e) => setUseFolder(e.target.checked)} className="mt-0.5 size-4 accent-(--accent)" />
          <span>
            Use the same languages for all translations in this folder
            <span className="block text-(--muted)">
              {draft.folder}: this step is skipped for the translations in the folder, but it stays available.
            </span>
          </span>
        </label>
      )}

      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={done} disabled={!target.trim()} />} />
      {!target.trim() && <p className="text-sm leading-relaxed text-(--muted)">Enter a target language to continue</p>}
    </div>
  )
}

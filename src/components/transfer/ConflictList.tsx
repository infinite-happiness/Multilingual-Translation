import type { ReactNode } from 'react'
import { languagesSummary } from '../../features/translation/languages'
import { publishingText } from '../../features/translation/publishing'
import { unresolvedCount, type ImportPlan, type MergeTranslationPlan, type Side } from '../../features/transfer/plan'
import { keepExistingForRemaining, setFolderChoice, setSentenceChoice, setSentenceTake, setSettingChoice } from '../../features/transfer/review'
import { plural } from '../../lib/plural'
import type { SentenceItem, SourceLanguage } from '../../store/useStore'

/** Changes the plan of the import dialog; the dialog keeps the plan, since it also has to keep the choices when the user goes back. */
type Change = (change: (plan: ImportPlan) => ImportPlan) => void

const sourceText = ({ name, translate, transliterate }: SourceLanguage) => {
  if (translate) return name
  return `${name} (${transliterate ? 'transliterated' : 'kept as it is'})`
}
const sourcesText = (sources: SourceLanguage[]) => sources.map(sourceText).join(', ')

function Text({ children }: { children: string }) {
  return children.trim() ? <span className="whitespace-pre-line break-words">{children}</span> : <span className="italic text-(--muted)">(empty)</span>
}

function Version({ sentence }: { sentence: SentenceItem }) {
  const note = sentence.comment?.trim()
  return (
    <>
      <Text>{sentence.translation}</Text>
      {note && <span className="mt-1 block text-xs text-(--muted)">Comment: {note}</span>}
    </>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{label}</p>
      {children}
    </div>
  )
}

interface ChoiceProps {
  /** Ties the two options together as one group. */
  name: string
  /** The side that is chosen; null while nothing is, which is shown as a red frame. */
  value: Side | null
  existing: ReactNode
  imported: ReactNode
  onChange: (side: Side) => void
}

/** Two options side by side: keep what the app has, or use what the file has. */
function Choice({ name, value, existing, imported, onChange }: ChoiceProps) {
  const option = (side: Side, label: string, content: ReactNode) => (
    <label
      className={`block cursor-pointer rounded-md border p-2 text-sm ${value === side ? 'border-(--accent) bg-(--raised)' : 'border-(--line) hover:border-(--muted)'}`}
    >
      <span className="mb-1 flex items-center gap-2 text-xs font-medium text-(--muted)">
        <input type="radio" name={name} checked={value === side} onChange={() => onChange(side)} className="size-4 accent-(--accent)" />
        {label}
      </span>
      <span className="block">{content}</span>
    </label>
  )
  return (
    <div role="radiogroup" className={`grid gap-2 rounded-md border p-1 md:grid-cols-2 ${value === null ? 'border-(--tone-red)' : 'border-transparent'}`}>
      {option('mine', 'Keep existing', existing)}
      {option('imported', 'Use imported', imported)}
    </div>
  )
}

function TranslationConflicts({ translation, onChange }: { translation: MergeTranslationPlan; onChange: Change }) {
  const { index } = translation
  const differing = translation.sentences.filter((sentence) => sentence.kind === 'differs').length
  const onlyInFile = translation.sentences.filter((sentence) => sentence.kind === 'add').length
  const counts = [
    differing > 0 && plural(differing, 'differing sentence', 'differing sentences'),
    onlyInFile > 0 && `${plural(onlyInFile, 'sentence', 'sentences')} only in the file`,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <details open className="rounded-lg border border-(--line)">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
        {translation.title}
        {translation.folder && <span className="font-normal text-(--muted)"> in {translation.folder}</span>}
        {counts && <span className="block text-xs font-normal text-(--muted)">{counts}</span>}
      </summary>
      <div className="space-y-4 border-t border-(--line) p-3">
        {translation.language && (
          <Field label="Target language">
            <Choice
              name={`language-${index}`}
              value={translation.language.choice}
              existing={<Text>{translation.language.mine ?? ''}</Text>}
              imported={<Text>{translation.language.imported}</Text>}
              onChange={(side) => onChange((plan) => setSettingChoice(plan, index, 'language', side))}
            />
          </Field>
        )}
        {translation.sourceLanguages && (
          <Field label="Languages of the text">
            <Choice
              name={`sources-${index}`}
              value={translation.sourceLanguages.choice}
              existing={<Text>{sourcesText(translation.sourceLanguages.mine ?? [])}</Text>}
              imported={<Text>{sourcesText(translation.sourceLanguages.imported)}</Text>}
              onChange={(side) => onChange((plan) => setSettingChoice(plan, index, 'sourceLanguages', side))}
            />
          </Field>
        )}
        {translation.publishing && (
          <Field label="Publishing data">
            <Choice
              name={`publishing-${index}`}
              value={translation.publishing.choice}
              existing={<Text>{translation.publishing.mine ? publishingText(translation.publishing.mine) : ''}</Text>}
              imported={<Text>{publishingText(translation.publishing.imported)}</Text>}
              onChange={(side) => onChange((plan) => setSettingChoice(plan, index, 'publishing', side))}
            />
          </Field>
        )}

        {translation.sentences.map((sentence, position) => {
          if (sentence.kind === 'keep') return null
          if (sentence.kind === 'differs') {
            return (
              <div key={position} className="space-y-1">
                <p className="break-words text-sm font-medium">{sentence.mine.original}</p>
                <Choice
                  name={`sentence-${index}-${position}`}
                  value={sentence.choice}
                  existing={<Version sentence={sentence.mine} />}
                  imported={<Version sentence={sentence.imported} />}
                  onChange={(side) => onChange((plan) => setSentenceChoice(plan, index, position, side))}
                />
              </div>
            )
          }
          return (
            <label key={position} className="flex cursor-pointer items-start gap-2 rounded-md border border-(--line) p-2 text-sm">
              <input
                type="checkbox"
                checked={sentence.take}
                onChange={(e) => {
                  const take = e.target.checked
                  onChange((plan) => setSentenceTake(plan, index, position, take))
                }}
                className="mt-0.5 size-4 shrink-0 accent-(--accent)"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-(--muted)">Only in the file: add this sentence</span>
                <span className="block break-words">{sentence.sentence.original}</span>
                {sentence.sentence.translation.trim() && <span className="block break-words text-(--muted)">{sentence.sentence.translation}</span>}
              </span>
            </label>
          )
        })}
      </div>
    </details>
  )
}

interface Props {
  /** The part of the plan that was ticked. */
  plan: ImportPlan
  onChange: Change
}

/** Everything the user has to decide before importing: differing folder settings, and for each existing translation its settings and sentences. */
export function ConflictList({ plan, onChange }: Props) {
  const folders = plan.folders.filter((folder) => folder.exists && (folder.languages || folder.publishing))
  const merges = plan.translations.filter((translation): translation is MergeTranslationPlan => translation.kind === 'merge')
  const unresolved = unresolvedCount(plan)
  const anyDiffering = merges.some((translation) => translation.sentences.some((sentence) => sentence.kind === 'differs'))

  return (
    <div className="space-y-4">
      {anyDiffering && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-(--muted)" aria-live="polite">
            {unresolved > 0 ? `${plural(unresolved, 'differing sentence needs', 'differing sentences need')} a choice.` : 'Every differing sentence has a choice.'}
          </p>
          <button
            type="button"
            disabled={unresolved === 0}
            onClick={() => onChange(keepExistingForRemaining)}
            className="rounded-md border border-(--line) px-3 py-1.5 text-sm hover:border-(--muted) disabled:opacity-40"
          >
            Keep existing for all remaining conflicts
          </button>
        </div>
      )}

      {folders.map((folder) => (
        <section key={folder.name} className="space-y-3 rounded-lg border border-(--line) p-3">
          <h3 className="text-sm font-medium">Folder {folder.name}</h3>
          {folder.languages && (
            <Field label="Languages shared by the folder">
              <Choice
                name={`folder-${folder.name}-languages`}
                value={folder.languages.choice}
                existing={<Text>{folder.languages.mine ? languagesSummary(folder.languages.mine.language, folder.languages.mine.sourceLanguages) : ''}</Text>}
                imported={<Text>{languagesSummary(folder.languages.imported.language, folder.languages.imported.sourceLanguages)}</Text>}
                onChange={(side) => onChange((current) => setFolderChoice(current, folder.name, 'languages', side))}
              />
            </Field>
          )}
          {folder.publishing && (
            <Field label="Publishing data shared by the folder">
              <Choice
                name={`folder-${folder.name}-publishing`}
                value={folder.publishing.choice}
                existing={<Text>{folder.publishing.mine ? publishingText(folder.publishing.mine) : ''}</Text>}
                imported={<Text>{publishingText(folder.publishing.imported)}</Text>}
                onChange={(side) => onChange((current) => setFolderChoice(current, folder.name, 'publishing', side))}
              />
            </Field>
          )}
        </section>
      ))}

      {merges.map((translation) => (
        <TranslationConflicts key={translation.index} translation={translation} onChange={onChange} />
      ))}
    </div>
  )
}

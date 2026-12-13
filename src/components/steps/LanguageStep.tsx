import { useState } from 'react'
import { useStore, type SourceLanguage } from '../../store/useStore'
import { knownSourceLanguages, sameLanguage, translationsUsing, usedLanguages } from '../../features/translation/languages'
import { ConfirmDialog } from '../ConfirmDialog'
import { focusOpenStep } from '../../lib/scroll'
import { useStepState } from '../../lib/viewState'
import { CheckIcon } from './BarIcons'
import { BarButton, StepActions } from './StepBar'

const field = 'w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 outline-none focus:border-(--accent)'

/** What the button of a source language shows for what is done with its words. */
const handling = ({ translate, transliterate }: SourceLanguage) => {
  if (translate) return { mark: '✓', label: 'translate', box: 'border-(--accent) bg-(--accent) text-(--accent-ink)' }
  if (transliterate) return { mark: '⇄', label: 'transliterate', box: 'border-(--accent) text-(--accent)' }
  return { mark: '', label: "don't translate", box: 'border-(--muted)' }
}

/** The next choice in the order translate, don't translate, transliterate. */
const nextHandling = ({ name, translate, transliterate }: SourceLanguage): SourceLanguage => {
  if (translate) return { name, translate: false }
  if (transliterate) return { name, translate: true }
  return { name, translate: false, transliterate: true }
}

export function LanguageStep() {
  const { languages, history, draft, confirmLanguages, removeLanguage } = useStore()
  // Both sections are edited as copies and only stored when Done is pressed. A copy starts over when the saved data changes.
  const [target, setTarget] = useStepState('target', draft.language, draft.language)
  const [sources, setSources] = useStepState<SourceLanguage[]>('sources', draft.sourceLanguages, draft.sourceLanguages)
  const [newSource, setNewSource] = useStepState('newSource', '')
  const [useFolder, setUseFolder] = useStepState('useFolder', draft.useFolderLanguages, draft.useFolderLanguages)
  // The language whose button could not be removed because translations use it.
  const [blocked, setBlocked] = useState<string | null>(null)

  const usedTargets = usedLanguages(languages, history)
  const known = knownSourceLanguages(history)
  const suggestions = known.filter((k) => !sources.some((s) => sameLanguage(s.name, k.name)))

  // A language used before comes back with the choice it had most recently; a new one is set to translate.
  const addSource = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed || sources.some((s) => sameLanguage(s.name, trimmed))) return
    const remembered = known.find((k) => sameLanguage(k.name, trimmed))
    setSources([...sources, remembered ?? { name: trimmed, translate: true }])
    setNewSource('')
  }
  const cycle = (name: string) => setSources(sources.map((s) => (s.name === name ? nextHandling(s) : s)))
  const remove = (name: string) => setSources(sources.filter((s) => s.name !== name))

  const removeButton = (language: string) => {
    if (translationsUsing(history, language).length > 0) setBlocked(language)
    else removeLanguage(language)
  }
  const blockedBy = blocked ? translationsUsing(history, blocked) : []

  const done = () => {
    confirmLanguages(target.trim(), sources, useFolder)
    focusOpenStep()
  }

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${active ? 'border-(--accent) text-(--accent)' : 'border-(--line) text-(--muted) hover:text-(--text)'}`

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <label className="block font-medium" htmlFor="lang">
          Target language
        </label>
        <p id="lang-description" className="max-w-prose text-sm leading-relaxed text-(--muted)">
          The language to translate into.
        </p>
        <input id="lang" aria-describedby="lang-description" value={target} onChange={(e) => setTarget(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && done()} className={field} />
        {usedTargets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {usedTargets.map((l) => (
              <span
                key={l}
                className={`inline-flex items-center overflow-hidden rounded-full border text-sm ${sameLanguage(target, l) ? 'border-(--accent) text-(--accent)' : 'border-(--line) text-(--muted)'
                  }`}
              >
                <button type="button" onClick={() => setTarget(l)} className="py-1 pr-1 pl-3 hover:text-(--text)">
                  {l}
                </button>
                <button
                  type="button"
                  onClick={() => removeButton(l)}
                  aria-label={`Remove the language button ${l}`}
                  className="px-2 py-1 hover:bg-(--raised) hover:text-(--text)"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <label className="block font-medium" htmlFor="source-lang">
          Source languages
        </label>
        <p id="source-lang-description" className="max-w-prose text-sm leading-relaxed text-(--muted)">
          The languages used in the text.
          Tick the ones to translate, and choose don't translate to keep words in exact characters, or transliterate if you translate to a different script.
          If you're translating from English and Sanskrit, add English and Sanskrit.
          If you want to translate English words and keep the Sanskrit words in Sanskrit, make sure English is set to <strong>translate</strong> and Sanskrit is set to <strong>don't translate</strong>.
        </p>
        <div className="flex gap-2">
          <input
            id="source-lang"
            value={newSource}
            onChange={(e) => setNewSource(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addSource(newSource)}
            aria-describedby="source-lang-description source-hint"
            className={`${field} min-w-0 flex-1`}
          />
          <button
            type="button"
            onClick={() => addSource(newSource)}
            disabled={!newSource.trim() || sources.some((s) => sameLanguage(s.name, newSource.trim()))}
            className="shrink-0 rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40"
          >
            Add
          </button>
        </div>
        <p id="source-hint" className="max-w-prose text-sm leading-relaxed text-(--muted)">
          Press Enter to add a language.
        </p>
        {sources.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {sources.map((s) => (
              <li key={s.name} className="flex overflow-hidden rounded-full border border-(--line)">
                <button type="button" onClick={() => cycle(s.name)} className="flex items-center gap-2 py-1 pr-2 pl-3 text-sm hover:bg-(--raised)">
                  <span className={`grid size-4 place-items-center rounded-sm border text-[10px] ${handling(s).box}`} aria-hidden>
                    {handling(s).mark}
                  </span>
                  {s.name}
                  <span className="text-(--muted)">{handling(s).label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => remove(s.name)}
                  aria-label={`Remove ${s.name}`}
                  className="px-2 text-sm text-(--muted) hover:bg-(--raised) hover:text-(--text)"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
        {suggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-(--muted)">Used before:</span>
            {suggestions.map((k) => (
              <button key={k.name} type="button" onClick={() => addSource(k.name)} className={chip(false)}>
                + {k.name}
              </button>
            ))}
          </div>
        )}
      </section>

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

      <ConfirmDialog open={!!blocked} title={`“${blocked}” is still used`} onClose={() => setBlocked(null)}>
        <p>
          It is the language of {blockedBy.length} {blockedBy.length === 1 ? 'translation' : 'translations'}:{' '}
          {blockedBy.map((h) => h.title || h.language).join(', ')}.
        </p>
        <p>Delete those translations, or change their language, and then the button can be removed.</p>
      </ConfirmDialog>

      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={done} disabled={!target.trim()} />} />
      {!target.trim() && <p className="text-sm leading-relaxed text-(--muted)">Enter a target language to continue</p>}
    </div>
  )
}

import { useState } from 'react'
import { useStore, type SourceLanguage } from '../../store/useStore'
import { knownSourceLanguages, sameLanguage, translationsUsing, usedLanguages } from '../../features/translation/languages'
import { ConfirmDialog } from '../ConfirmDialog'
import { chip, field } from './fieldStyles'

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

interface Props {
  target: string
  onTarget: (target: string) => void
  sources: SourceLanguage[]
  onSources: (sources: SourceLanguage[]) => void
  /** The text of the field for adding a source language. */
  newSource: string
  onNewSource: (newSource: string) => void
  /** Called when Enter is pressed in the target language field. */
  onSubmit: () => void
  /** The start of the element ids, so that two copies on the screen do not share ids. */
  idPrefix?: string
}

/** The target language and the source languages with their buttons. What is entered is kept by the parent, which decides when it is saved. */
export function LanguageFields({ target, onTarget, sources, onSources, newSource, onNewSource, onSubmit, idPrefix = '' }: Props) {
  const { languages, history, removeLanguage } = useStore()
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
    onSources([...sources, remembered ?? { name: trimmed, translate: true }])
    onNewSource('')
  }
  const cycle = (name: string) => onSources(sources.map((s) => (s.name === name ? nextHandling(s) : s)))
  const remove = (name: string) => onSources(sources.filter((s) => s.name !== name))

  const removeButton = (language: string) => {
    if (translationsUsing(history, language).length > 0) setBlocked(language)
    else removeLanguage(language)
  }
  const blockedBy = blocked ? translationsUsing(history, blocked) : []

  return (
    <>
      <section className="space-y-3">
        <label className="block font-medium" htmlFor={`${idPrefix}lang`}>
          Target language
        </label>
        <p id={`${idPrefix}lang-description`} className="max-w-prose text-sm leading-relaxed text-(--muted)">
          The language to translate into.
        </p>
        <input
          id={`${idPrefix}lang`}
          aria-describedby={`${idPrefix}lang-description`}
          value={target}
          onChange={(e) => onTarget(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
          className={field}
        />
        {usedTargets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {usedTargets.map((l) => (
              <span
                key={l}
                className={`inline-flex items-center overflow-hidden rounded-full border text-sm ${sameLanguage(target, l) ? 'border-(--accent) text-(--accent)' : 'border-(--line) text-(--muted)'
                  }`}
              >
                <button type="button" onClick={() => onTarget(l)} className="py-1 pr-1 pl-3 hover:text-(--text)">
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
        <label className="block font-medium" htmlFor={`${idPrefix}source-lang`}>
          Source languages
        </label>
        <p id={`${idPrefix}source-lang-description`} className="max-w-prose text-sm leading-relaxed text-(--muted)">
          The languages used in the text.
          Tick the ones to translate, and choose don't translate to keep words in exact characters, or transliterate if you translate to a different script.
          If you're translating from English and Sanskrit, add English and Sanskrit.
          If you want to translate English words and keep the Sanskrit words in Sanskrit, make sure English is set to <strong>translate</strong> and Sanskrit is set to <strong>don't translate</strong>.
        </p>
        <div className="flex gap-2">
          <input
            id={`${idPrefix}source-lang`}
            value={newSource}
            onChange={(e) => onNewSource(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addSource(newSource)}
            aria-describedby={`${idPrefix}source-lang-description ${idPrefix}source-hint`}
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
        <p id={`${idPrefix}source-hint`} className="max-w-prose text-sm leading-relaxed text-(--muted)">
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

      <ConfirmDialog open={!!blocked} title={`“${blocked}” is still used`} onClose={() => setBlocked(null)}>
        <p>
          It is the language of {blockedBy.length} {blockedBy.length === 1 ? 'translation' : 'translations'}:{' '}
          {blockedBy.map((h) => h.title || h.language).join(', ')}.
        </p>
        <p>Delete those translations, or change their language, and then the button can be removed.</p>
      </ConfirmDialog>
    </>
  )
}

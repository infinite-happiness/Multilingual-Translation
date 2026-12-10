import { useState } from 'react'
import { useStore, type SourceLanguage } from '../../store/useStore'
import { aliasesOf, displayWord, findEntry, startsCapitalized, wordKey, type DictTranslation, type DictWord } from '../../features/dictionary/types'
import { TranslationItem } from './TranslationItem'
import { WordOptions } from './WordOptions'
import { compactFieldClass, fieldClass, primaryButton, secondaryButton, translationColumns } from './styles'

interface Props {
  word: string
  /** True when a new word is being added; the word is then typed in the editor. */
  creating?: boolean
  language: string
  /** Switches the dialog to the entry of another word, for instance after linking to it. */
  onNavigate: (word: string) => void
  onClose: () => void
}

/** A new word starts in the first source language that is ticked to translate, or else the first source language. */
const defaultLanguage = (sources: SourceLanguage[]) => (sources.find((s) => s.translate) ?? sources[0])?.name ?? ''

/** The default language only comes from the open translation when that translation's target language is the dictionary's. */
const defaultLanguageFor = (dictionaryLanguage: string) => {
  const draft = useStore.getState().draft
  return draft.language === dictionaryLanguage ? defaultLanguage(draft.sourceLanguages) : ''
}

/**
 * Edits the dictionary entry of one word; nothing reaches the dictionary until Save is pressed, except links to
 * other words, which are stored as soon as they are made or removed.
 */
export function WordEditor({ word, creating = false, language, onNavigate, onClose }: Props) {
  const saveWord = useStore((s) => s.saveWord)
  const linkWord = useStore((s) => s.linkWord)
  const unlinkWord = useStore((s) => s.unlinkWord)
  const dictionary = useStore((s) => s.dictionaries[language])
  // The editor works on copies of the stored data.
  const [fields, setFields] = useState(() => useStore.getState().dictionaries[language]?.fields ?? [])
  const [entry, setEntry] = useState<DictWord>(
    () =>
      findEntry(useStore.getState().dictionaries[language], word) ?? {
        word,
        capitalized: startsCapitalized(word),
        language: defaultLanguageFor(language),
        translations: [],
        custom: {},
      },
  )
  const [newTranslation, setNewTranslation] = useState('')
  // For a new word the Capitalized box follows the typed word until the box is changed by hand.
  const [capitalizedTouched, setCapitalizedTouched] = useState(false)
  const [newField, setNewField] = useState('')
  // Maps the stored name of each renamed field to its new name; the other words are renamed when Save is pressed.
  const [renames, setRenames] = useState<Record<string, string>>({})
  const [fieldError, setFieldError] = useState('')
  const [linkInput, setLinkInput] = useState('')

  const setTranslations = (translations: DictTranslation[]) => setEntry((e) => ({ ...e, translations }))

  const addTranslation = () => {
    const text = newTranslation.trim()
    if (!text) return
    setTranslations([...entry.translations, { id: crypto.randomUUID(), text, example: '' }])
    setNewTranslation('')
  }
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= entry.translations.length) return
    const list = [...entry.translations]
    ;[list[index], list[target]] = [list[target], list[index]]
    setTranslations(list)
  }

  const fieldName = newField.trim()
  const fieldTaken = fields.some((f) => f.toLowerCase() === fieldName.toLowerCase())
  const addField = () => {
    if (!fieldName || fieldTaken) return
    setFields([...fields, fieldName])
    setNewField('')
  }
  // Renames the field at `index` and returns whether that worked. An empty name, or one that another field has, is refused.
  const renameField = (index: number, value: string) => {
    const old = fields[index]
    const name = value.trim()
    if (name === old) return true
    if (!name || fields.some((f, i) => i !== index && f.toLowerCase() === name.toLowerCase())) return false
    setFields(fields.map((f, i) => (i === index ? name : f)))
    // The value of this word moves to the new name at once.
    setEntry((e) => {
      const { [old]: oldValue, ...rest } = e.custom
      return oldValue === undefined ? e : { ...e, custom: { ...rest, [name]: oldValue } }
    })
    // The stored name this field started with. A field added in this dialog has none, and neither has a field that took the name of a renamed one.
    const stored = Object.keys(renames).find((k) => renames[k] === old) ?? (old in renames || !dictionary?.fields.includes(old) ? undefined : old)
    if (stored !== undefined) {
      const next = { ...renames, [stored]: name }
      if (name === stored) delete next[stored]
      setRenames(next)
    }
    return true
  }

  const typedWord = entry.word.trim()
  const exists = creating && !!dictionary?.words[wordKey(typedWord)]
  const linkedTo = creating && !exists && typedWord ? findEntry(dictionary, typedWord) : undefined
  const changeWord = (value: string) =>
    setEntry((e) => ({ ...e, word: value, capitalized: capitalizedTouched ? e.capitalized : startsCapitalized(value) }))
  const changeOptions = (patch: Partial<DictWord>) => {
    if ('capitalized' in patch) setCapitalizedTouched(true)
    setEntry((e) => ({ ...e, ...patch }))
  }

  const save = () => {
    saveWord(language, fields, { ...entry, word: typedWord }, renames)
    onClose()
  }

  // The opened word has no entry of its own but is linked to one, and that entry is the one shown here.
  const openedKey = wordKey(word)
  const hasOwnEntry = !!dictionary?.words[openedKey]
  const linksTo = !creating && !hasOwnEntry ? findEntry(dictionary, word) : undefined
  const canLink = !creating && !hasOwnEntry && !linksTo
  const aliases = creating ? [] : aliasesOf(dictionary, entry)

  const linkTyped = linkInput.trim()
  const linkEntry = linkTyped ? findEntry(dictionary, linkTyped) : undefined
  const linkToSelf = !!linkTyped && wordKey(linkTyped) === openedKey
  const link = () => {
    if (!linkTyped || linkToSelf) return
    // A word that is not in the dictionary yet is created without translations, in the language of this word, so it can be filled in next.
    const target: DictWord = linkEntry ?? { word: linkTyped, capitalized: startsCapitalized(linkTyped), language: entry.language, translations: [], custom: {} }
    if (!linkEntry) saveWord(language, dictionary?.fields ?? [], target)
    linkWord(language, word, target.word)
    onNavigate(target.word)
  }
  const removeLink = () => {
    unlinkWord(language, word)
    onNavigate(word)
  }

  return (
    <>
      <p className="text-sm text-(--muted)">Dictionary · {language}</p>
      <h2 id="word-title" className="mt-1 break-words text-xl font-medium">
        {creating ? 'New word' : displayWord(entry)}
      </h2>
      {linksTo && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md bg-(--raised) px-3 py-2 text-sm">
          <span>
            “{word}” is linked to this entry, so it shows the same entry.
          </span>
          <button type="button" onClick={removeLink} className={secondaryButton}>
            Remove link
          </button>
        </div>
      )}
      <WordOptions entry={entry} language={language} onChange={changeOptions}>
        {creating && (
          <label className="block min-w-56 flex-1 text-sm text-(--muted)">
            Word
            <input id="new-word" autoFocus value={entry.word} onChange={(e) => changeWord(e.target.value)} className={`${compactFieldClass} mt-1 text-(--text)`} />
          </label>
        )}
      </WordOptions>
      {exists && <p className="mt-2 text-sm text-(--muted)">“{typedWord}” is already in the dictionary. Open it from the list to edit it.</p>}
      {linkedTo && (
        <p className="mt-2 text-sm text-(--muted)">
          “{typedWord}” is already linked to “{displayWord(linkedTo)}”. Open that word from the list to edit it.
        </p>
      )}

      <section className="mt-5 space-y-3">
        <h3 className="font-medium">Translations</h3>
        <p className="text-sm text-(--muted)">The first translation has the highest priority.</p>
        {entry.translations.length === 0 ? (
          <p className="text-sm text-(--muted)">No translations yet.</p>
        ) : (
          <div className="space-y-1.5">
            {/* The header only labels the columns of the table; on narrow screens the example is under the translation, so it is left out. */}
            <div aria-hidden className={`hidden gap-x-2 text-xs text-(--muted) md:grid ${translationColumns}`}>
              <span className="text-center">#</span>
              <span>Translation</span>
              <span>Example</span>
              <span />
            </div>
            <ol className="space-y-1.5">
              {entry.translations.map((t, i) => (
                <TranslationItem
                  key={t.id}
                  index={i}
                  count={entry.translations.length}
                  translation={t}
                  onChange={(patch) => setTranslations(entry.translations.map((x) => (x.id === t.id ? { ...x, ...patch } : x)))}
                  onMove={(direction) => move(i, direction)}
                  onRemove={() => setTranslations(entry.translations.filter((x) => x.id !== t.id))}
                />
              ))}
            </ol>
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={newTranslation}
            onChange={(e) => setNewTranslation(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTranslation()}
            aria-label="New translation"
            placeholder="New translation"
            className={fieldClass}
          />
          <button type="button" onClick={addTranslation} disabled={!newTranslation.trim()} className={`${secondaryButton} shrink-0`}>
            Add translation
          </button>
        </div>
      </section>

      <section className="mt-6 space-y-3">
        <h3 className="font-medium">Custom fields</h3>
        <p className="text-sm text-(--muted)">A field you add here is added to every word in this dictionary. Edit a name to rename the field in every word when you press Save.</p>
        {fields.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map((name, i) => (
              // Keyed by position, so the inputs keep their focus when a field is renamed.
              <div key={i} className="min-w-0 space-y-1">
                <input
                  defaultValue={name}
                  onBlur={(e) => {
                    if (renameField(i, e.target.value)) {
                      e.target.value = e.target.value.trim()
                      setFieldError('')
                    } else {
                      e.target.value = name
                      setFieldError('A field needs a name that no other field has.')
                    }
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  aria-label={`Name of the field ${name}`}
                  className={`${compactFieldClass} text-sm text-(--muted)`}
                />
                <input
                  value={entry.custom[name] ?? ''}
                  onChange={(e) => setEntry((prev) => ({ ...prev, custom: { ...prev.custom, [name]: e.target.value } }))}
                  aria-label={`Value of ${name}`}
                  className={`${compactFieldClass} text-(--text)`}
                />
              </div>
            ))}
          </div>
        )}
        {fieldError && <p className="text-sm text-(--tone-red)">{fieldError}</p>}
        <div className="flex gap-2">
          <input
            value={newField}
            onChange={(e) => setNewField(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addField()}
            aria-label="Name of the new field"
            placeholder="Name of the new field"
            className={fieldClass}
          />
          <button type="button" onClick={addField} disabled={!fieldName || fieldTaken} className={`${secondaryButton} shrink-0`}>
            Add field
          </button>
        </div>
      </section>

      {/* Below the custom fields, so the translations come first when a word is added. */}
      {canLink && (
        <section className="mt-6 space-y-3">
          <h3 className="font-medium">Link to another word</h3>
          <p className="text-sm text-(--muted)">
            If “{word}” is another form of a word, such as a plural, link it to that word and it will show the same entry.
          </p>
          <div className="flex gap-2">
            <input
              list="link-targets"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && link()}
              aria-label="The word to link to"
              placeholder="The word to link to"
              className={fieldClass}
            />
            <datalist id="link-targets">
              {Object.values(dictionary?.words ?? {}).map((w) => (
                <option key={wordKey(w.word)} value={displayWord(w)} />
              ))}
            </datalist>
            <button type="button" onClick={link} disabled={!linkTyped || linkToSelf} className={`${secondaryButton} shrink-0`}>
              {linkEntry ? 'Link' : 'Create and link'}
            </button>
          </div>
          {linkToSelf && <p className="text-sm text-(--muted)">A word cannot be linked to itself.</p>}
          {!linkToSelf && linkEntry && <p className="text-sm text-(--muted)">“{displayWord(linkEntry)}” is in the dictionary.</p>}
          {!linkToSelf && linkTyped && !linkEntry && (
            <p className="text-sm text-(--muted)">“{linkTyped}” is not in the dictionary yet. It is added without translations, so you can fill it in next.</p>
          )}
        </section>
      )}

      {aliases.length > 0 && (
        <section className="mt-6 space-y-2">
          <h3 className="font-medium">Linked words</h3>
          <p className="text-sm text-(--muted)">These words show this entry. A link is removed as soon as you press its x.</p>
          <ul className="flex flex-wrap gap-2">
            {aliases.map((alias) => (
              <li key={alias} className="flex items-center gap-1 rounded-full border border-(--line) py-0.5 pr-1 pl-3 text-sm">
                {alias}
                <button
                  type="button"
                  onClick={() => unlinkWord(language, alias)}
                  aria-label={`Remove the link from ${alias}`}
                  className="grid size-6 place-items-center rounded-full text-(--muted) hover:text-(--tone-red)"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="sticky bottom-0 -mx-6 -mb-6 mt-6 flex justify-end gap-2 border-t border-(--line) bg-(--surface) px-6 py-4">
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancel
        </button>
        <button type="button" onClick={save} disabled={creating && (!typedWord || exists || !!linkedTo)} className={primaryButton}>
          Save
        </button>
      </div>
    </>
  )
}

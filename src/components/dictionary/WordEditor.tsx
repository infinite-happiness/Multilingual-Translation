import { useState, type KeyboardEvent, type Ref } from 'react'
import { useStore, withRenamedFields, type SourceLanguage } from '../../store/useStore'
import { aliasesOf, displayWord, findEntry, startsCapitalized, wordKey, type DictTranslation, type DictWord } from '../../features/dictionary/types'
import { TranslationItem } from './TranslationItem'
import { WordOptions } from './WordOptions'
import { compactFieldClass, fieldClass, primaryButton, secondaryButton, translationColumns } from './styles'
import { sameLanguage } from '../../features/translation/languages'
import { isEnglishForm } from '../../features/translation/englishForms'

/** Existing words are offered for linking only while fewer than this many of them match what is typed. */
const MAX_SUGGESTIONS = 10

/** A link made in the editor that is stored when Save is pressed, together with the entry it leads to. */
export interface PendingLink {
  /** The word that is linked. */
  alias: string
  /** The entry linked to, including the translations and values taken over from the linked word. */
  entry: DictWord
  fields: string[]
  renames: Record<string, string>
}

interface Props {
  word: string
  /** True when a new word is being added; the word is then typed in the editor. */
  creating?: boolean
  language: string
  /** The link that led to this entry and is not stored yet. */
  pending?: PendingLink
  /** Switches the dialog to the entry of another word, for instance after linking to it. */
  onNavigate: (word: string, link?: PendingLink) => void
  onClose: () => void
  /** Given the Save button, so the dialog can put the focus on it. */
  saveRef?: Ref<HTMLButtonElement>
}

/**
 * A new word starts in the first source language that is ticked to translate, or else the first source language.
 * When English is one of the source languages and the English word list is loaded, an English word starts in English and any other word
 * in the first other source language. Without a word (a word that is typed in the dialog) or without another source language, the default is kept.
 */
const defaultLanguage = (sources: SourceLanguage[], word: string) => {
  const english = sources.find((s) => sameLanguage(s.name, 'English'))
  if (english && word) {
    const isEnglish = isEnglishForm(word)
    if (isEnglish) return english.name
    const other = isEnglish === false ? sources.find((s) => s !== english) : undefined
    if (other) return other.name
  }
  return (sources.find((s) => s.translate) ?? sources[0])?.name ?? ''
}

/** The default language only comes from the open translation when that translation's target language is the dictionary's. */
const defaultLanguageFor = (dictionaryLanguage: string, word: string) => {
  const draft = useStore.getState().draft
  return draft.language === dictionaryLanguage ? defaultLanguage(draft.sourceLanguages, word) : ''
}

/**
 * Edits the dictionary entry of one word; nothing reaches the dictionary until the word is saved, except the removal
 * of links, which is stored at once.
 */
export function WordEditor({ word, creating = false, language, pending, onNavigate, onClose, saveRef }: Props) {
  const saveWord = useStore((s) => s.saveWord)
  const linkWord = useStore((s) => s.linkWord)
  const unlinkWord = useStore((s) => s.unlinkWord)
  const dictionary = useStore((s) => s.dictionaries[language])
  // The editor works on copies of the stored data.
  const [fields, setFields] = useState(() => pending?.fields ?? useStore.getState().dictionaries[language]?.fields ?? [])
  const [entry, setEntry] = useState<DictWord>(
    () =>
      pending?.entry ??
      findEntry(useStore.getState().dictionaries[language], word) ?? {
        word,
        capitalized: startsCapitalized(word),
        language: defaultLanguageFor(language, word),
        translations: [],
        custom: {},
      },
  )
  const [newTranslation, setNewTranslation] = useState('')
  // For a new word the Capitalized box follows the typed word until the box is changed by hand.
  const [capitalizedTouched, setCapitalizedTouched] = useState(false)
  const [newField, setNewField] = useState('')
  // Maps the stored name of each renamed field to its new name; the other words are renamed when Save is pressed.
  const [renames, setRenames] = useState<Record<string, string>>(() => pending?.renames ?? {})
  const [fieldError, setFieldError] = useState('')
  // Whether the clicked word is linked to the word it is changed to; ticked until the box is unticked.
  const [linkWritten, setLinkWritten] = useState(true)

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

  // The opened word has no entry of its own but is linked to one, and that entry is the one shown here.
  const openedKey = wordKey(word)
  const hasOwnEntry = !!dictionary?.words[openedKey]
  const linksTo = !creating && !hasOwnEntry ? findEntry(dictionary, word) : undefined
  const canLink = !creating && !pending && !hasOwnEntry && !linksTo
  const storedAliases = creating ? [] : aliasesOf(dictionary, entry)
  const aliases = (pending ? [...storedAliases, wordKey(pending.alias)] : storedAliases).sort((a, b) => a.localeCompare(b))
  // A clicked word that has no entry can be changed here, for instance to its basic form, and is then linked to the changed word.
  const changed = canLink && !!typedWord && wordKey(typedWord) !== openedKey
  // The changed word is already in the dictionary, so saving links the clicked word to that entry.
  const editedEntry = changed ? findEntry(dictionary, typedWord) : undefined
  // The existing words that start with the changed word, offered for linking while there are few enough to choose from.
  const typedKey = wordKey(typedWord)
  const suggestions = changed
    ? Object.values(dictionary?.words ?? {})
        .filter((w) => wordKey(w.word).startsWith(typedKey) && wordKey(w.word) !== typedKey)
        .sort((a, b) => a.word.localeCompare(b.word))
    : []

  // The fields and the entry including the text of the inputs that was not added with its button.
  const withTypedInputs = () => {
    const text = newTranslation.trim()
    const translations = text ? [...entry.translations, { id: crypto.randomUUID(), text, example: '' }] : entry.translations
    return {
      fields: fieldName && !fieldTaken ? [...fields, fieldName] : fields,
      entry: { ...entry, word: typedWord, translations },
    }
  }

  // Joins this word with the entry of `name`. The translations of that entry keep priority, and only its empty fields take values from this word.
  const linkTo = (name: string): PendingLink => {
    const own = withTypedInputs()
    // A word that is not in the dictionary yet is created in the language of this word.
    const target: DictWord = findEntry(dictionary, name) ?? { word: name, capitalized: startsCapitalized(name), language: entry.language, translations: [], custom: {} }
    const { custom } = withRenamedFields(target, renames)
    for (const [field, value] of Object.entries(own.entry.custom)) {
      if (!custom[field]) custom[field] = value
    }
    const added = own.entry.translations.filter((t) => !target.translations.some((x) => x.text.trim() === t.text.trim()))
    return { alias: word, entry: { ...target, custom, translations: [...target.translations, ...added] }, fields: own.fields, renames }
  }
  const link = (name: string) => {
    if (!name || wordKey(name) === openedKey) return
    const next = linkTo(name)
    onNavigate(next.entry.word, next)
  }
  // A word that is typed or changed in the dialog needs text, and a new word must not be in the dictionary yet.
  const canSave = creating ? !!typedWord && !exists && !linkedTo : !canLink || !!typedWord
  const save = () => {
    if (!canSave) return
    const data = editedEntry ? linkTo(typedWord) : { ...withTypedInputs(), renames, alias: pending?.alias ?? (changed && linkWritten ? word : undefined) }
    saveWord(language, data.fields, data.entry, data.renames)
    // The entry is saved first, because a link needs an existing entry.
    if (data.alias) linkWord(language, data.alias, data.entry.word)
    onClose()
  }
  // Enter in a text input saves. An input marked with data-own-enter uses Enter for its own action while it has text, such as adding it.
  const saveOnEnter = (event: KeyboardEvent<HTMLDivElement>) => {
    const input = event.target
    // While an input method is composing a word, Enter belongs to it.
    if (event.key !== 'Enter' || event.repeat || event.nativeEvent.isComposing || !(input instanceof HTMLInputElement) || input.type !== 'text') return
    if (input.dataset.ownEnter !== undefined && input.value.trim()) return
    // Keeps this key press from also activating what gets the focus when the dialog closes.
    event.preventDefault()
    save()
  }
  const removeLink = () => {
    unlinkWord(language, word)
    onNavigate(word)
  }

  return (
    <div onKeyDown={saveOnEnter}>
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
        {(creating || canLink) && (
          <label className="block min-w-56 flex-1 text-sm text-(--muted)">
            Word
            <input
              id="new-word"
              autoFocus={creating}
              value={entry.word}
              onChange={(e) => changeWord(e.target.value)}
              onKeyDown={(e) => {
                // Enter links to the word that is typed when it is in the dictionary, instead of saving.
                if (e.key !== 'Enter' || e.nativeEvent.isComposing || !editedEntry) return
                e.preventDefault()
                e.stopPropagation()
                link(typedWord)
              }}
              className={`${compactFieldClass} mt-1 text-(--text)`}
            />
          </label>
        )}
      </WordOptions>
      {exists && <p className="mt-2 text-sm text-(--muted)">“{typedWord}” is already in the dictionary. Open it from the list to edit it.</p>}
      {linkedTo && (
        <p className="mt-2 text-sm text-(--muted)">
          “{typedWord}” is already linked to “{displayWord(linkedTo)}”. Open that word from the list to edit it.
        </p>
      )}
      {editedEntry && (
        <p className="mt-2 text-sm text-(--muted)">
          “{displayWord(editedEntry)}” is in the dictionary. Press Enter to link “{word}” to it.
        </p>
      )}
      {changed && !editedEntry && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={linkWritten} onChange={(e) => setLinkWritten(e.target.checked)} className="size-4 accent-(--accent)" />
          Link “{word}” to this word
        </label>
      )}
      {suggestions.length > 0 && suggestions.length < MAX_SUGGESTIONS && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-(--muted)">Link “{word}” to an existing word:</span>
          {suggestions.map((suggestion) => (
            <button key={wordKey(suggestion.word)} type="button" onClick={() => link(displayWord(suggestion))} className={secondaryButton}>
              {displayWord(suggestion)}
            </button>
          ))}
        </div>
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
            data-own-enter
            // The focus stays in the dialog after a link, so Enter can save.
            autoFocus={!!pending}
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
                  data-own-enter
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
            data-own-enter
            aria-label="Name of the new field"
            placeholder="Name of the new field"
            className={fieldClass}
          />
          <button type="button" onClick={addField} disabled={!fieldName || fieldTaken} className={`${secondaryButton} shrink-0`}>
            Add field
          </button>
        </div>
      </section>

      {aliases.length > 0 && (
        <section className="mt-6 space-y-2">
          <h3 className="font-medium">Linked words</h3>
          <p className="text-sm text-(--muted)">These words show this entry. A link is removed as soon as you press its x.</p>
          <ul className="flex flex-wrap gap-2">
            {aliases.map((alias) => (
              <li key={alias} className="flex items-center gap-1 rounded-full border border-(--line) py-0.5 pr-1 pl-3 text-sm">
                {alias}
                {pending && alias === wordKey(pending.alias) ? (
                  <span className="pr-2 text-(--muted)">(not saved yet)</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => unlinkWord(language, alias)}
                    aria-label={`Remove the link from ${alias}`}
                    className="grid size-6 place-items-center rounded-full text-(--muted) hover:text-(--tone-red)"
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="sticky bottom-0 -mx-6 -mb-6 mt-6 flex justify-end gap-2 border-t border-(--line) bg-(--surface) px-6 py-4">
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancel
        </button>
        <button ref={saveRef} type="button" onClick={save} disabled={!canSave} className={primaryButton}>
          Save
        </button>
      </div>
    </div>
  )
}

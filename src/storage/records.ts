import type { StepKey } from '../features/translation/steps'
import type { Dictionary } from '../features/dictionary/types'
import { unshareIncompleteFolders } from '../features/translation/folderSharing'
import { defaultPrint, type PrintSettings } from '../features/translation/print'
import { draftOf, emptyDraft, type Draft, type HistoryEntry, type StoredState } from '../store/useStore'
import { isDictionary, isObject, isPrint, isPublishing, isSentenceList, isSourceLanguages } from '../lib/validate'

// The saved data is split into records, so a change to one translation only writes that translation:
// - meta: the settings, the folders and the view state of the open translation
// - translation:<id>: one translation
// - dictionary:<language>: the dictionary of one language
const META = 'meta'
const TRANSLATION = 'translation:'
const DICTIONARY = 'dictionary:'

const FIRST_VERSION = 13

// The publishing data of an older version has no source text URL.
const withSourceUrl = (publishing: object) => ({ ...publishing, sourceUrl: '' })

// The publishing data of an older version has no notes.
const withNotes = (publishing: object) => ({ ...publishing, notes: '' })

// The translations of an older version have no print settings.
const withPrint = <T extends object>(item: T) => ({ ...item, print: defaultPrint(), useFolderPrint: false })

const withMarkdownNotes = <T extends { print: PrintSettings }>(item: T): T => ({ ...item, print: { ...item.print, markdownNotes: true } })

// Print settings that lack fields get the defaults for those.
const completePrint = (print: PrintSettings): PrintSettings => ({ ...defaultPrint(), ...print })
const withCompletePrint = <T extends { print: PrintSettings }>(item: T): T => ({ ...item, print: completePrint(item.print) })

// Each step converts the records of one format version to the next, so the first one converts version 13.
// A change to what is saved adds a step here, and that raises FORMAT_VERSION.
const UPGRADES: ((records: Map<string, unknown>) => void)[] = [
  // 13 to 14: the publishing data got a source text URL, so every place that holds publishing data gets an empty one.
  (records) => {
    for (const [key, value] of records) {
      if (key === META) {
        const meta = value as Meta
        records.set(key, {
          ...meta,
          folderPublishing: Object.fromEntries(Object.entries(meta.folderPublishing).map(([folder, publishing]) => [folder, withSourceUrl(publishing)])),
          unlisted: meta.unlisted && { ...meta.unlisted, publishing: withSourceUrl(meta.unlisted.publishing) },
        })
      } else if (key.startsWith(TRANSLATION)) {
        const entry = value as HistoryEntry
        records.set(key, { ...entry, publishing: withSourceUrl(entry.publishing) })
      }
    }
  },
  // 14 to 15: the two examples of a dictionary translation (original and translated) were replaced by one example. The old
  // examples are not kept, so every translation starts with an empty example.
  (records) => {
    for (const [key, value] of records) {
      if (!key.startsWith(DICTIONARY)) continue
      const dictionary = value as Dictionary
      records.set(key, {
        ...dictionary,
        words: Object.fromEntries(
          Object.entries(dictionary.words).map(([word, entry]) => [
            word,
            { ...entry, translations: entry.translations.map(({ id, text }) => ({ id, text, example: '' })) },
          ]),
        ),
      })
    }
  },
  // 15 to 16: the order of the translations can be changed, so it is saved. It starts as it was shown: newest first.
  (records) => {
    const order = [...records]
      .filter(([key]) => key.startsWith(TRANSLATION))
      .map(([, value]) => value as HistoryEntry)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((entry) => entry.id)
    records.set(META, { ...(records.get(META) as Meta), order })
  },
  // 16 to 17: the publishing data got notes, so every place that holds publishing data gets empty ones.
  (records) => {
    for (const [key, value] of records) {
      if (key === META) {
        const meta = value as Meta
        records.set(key, {
          ...meta,
          folderPublishing: Object.fromEntries(Object.entries(meta.folderPublishing).map(([folder, publishing]) => [folder, withNotes(publishing)])),
          unlisted: meta.unlisted && { ...meta.unlisted, publishing: withNotes(meta.unlisted.publishing) },
        })
      } else if (key.startsWith(TRANSLATION)) {
        const entry = value as HistoryEntry
        records.set(key, { ...entry, publishing: withNotes(entry.publishing) })
      }
    }
  },
  // 17 to 18: translations got print settings, so every translation gets the default ones and no folder shares any.
  (records) => {
    for (const [key, value] of records) {
      if (key === META) {
        const meta = value as Meta
        records.set(key, { ...meta, folderPrint: {}, unlisted: meta.unlisted && withPrint(meta.unlisted) })
      } else if (key.startsWith(TRANSLATION)) {
        records.set(key, withPrint(value as HistoryEntry))
      }
    }
  },
  // 18 to 19: converting notes from Markdown became the default, so it is turned on in all saved print settings.
  (records) => {
    for (const [key, value] of records) {
      if (key === META) {
        const meta = value as Meta
        records.set(key, {
          ...meta,
          folderPrint: Object.fromEntries(Object.entries(meta.folderPrint).map(([folder, print]) => [folder, { ...print, markdownNotes: true }])),
          unlisted: meta.unlisted && withMarkdownNotes(meta.unlisted),
        })
      } else if (key.startsWith(TRANSLATION)) {
        records.set(key, withMarkdownNotes(value as HistoryEntry))
      }
    }
  },
]

/** The version of the format the records are saved in. */
export const FORMAT_VERSION = FIRST_VERSION + UPGRADES.length

interface Meta extends Pick<StoredState, 'theme' | 'languages' | 'folders' | 'openFolders' | 'folderLanguages' | 'folderPublishing' | 'folderPrint'> {
  version: number
  /** The ids of the translations in the order they are listed in. */
  order: string[]
  /** The open translation. Its translation record holds its content once it is listed, so only its view state is kept here. */
  draftId: string
  done: StepKey[]
  open: StepKey[]
  focus: string
  /** The whole open translation while it is not listed yet; otherwise null. */
  unlisted: Draft | null
}

const metaOf = (state: StoredState): Meta => {
  const { draft } = state
  const listed = state.history.some((h) => h.id === draft.id)
  return {
    version: FORMAT_VERSION,
    order: state.history.map((h) => h.id),
    theme: state.theme,
    languages: state.languages,
    folders: state.folders,
    openFolders: state.openFolders,
    folderLanguages: state.folderLanguages,
    folderPublishing: state.folderPublishing,
    folderPrint: state.folderPrint,
    draftId: draft.id,
    done: draft.done,
    open: draft.open,
    focus: draft.focus,
    unlisted: listed ? null : draft,
  }
}

/** The keys of every record of the state. */
export const allKeys = (state: StoredState): string[] => [
  META,
  ...state.history.map((h) => TRANSLATION + h.id),
  ...Object.keys(state.dictionaries).map((language) => DICTIONARY + language),
]

/**
 * The keys of the records that differ between two states. The state is only ever replaced by new objects
 * and never changed in place, so objects that are the same object did not change.
 */
export function changedKeys(prev: StoredState, next: StoredState): string[] {
  const keys: string[] = []

  const before = metaOf(prev)
  const after = metaOf(next)
  // The order is a new list every time, so its content is compared.
  const sameOrder = before.order.length === after.order.length && before.order.every((id, i) => id === after.order[i])
  if (!sameOrder || (Object.keys(after) as (keyof Meta)[]).some((key) => key !== 'order' && !Object.is(before[key], after[key]))) keys.push(META)

  if (prev.history !== next.history) {
    const previous = new Map(prev.history.map((h) => [h.id, h]))
    for (const entry of next.history) {
      if (previous.get(entry.id) !== entry) keys.push(TRANSLATION + entry.id)
      previous.delete(entry.id)
    }
    // What is left was removed.
    for (const id of previous.keys()) keys.push(TRANSLATION + id)
  }

  if (prev.dictionaries !== next.dictionaries) {
    for (const language of new Set([...Object.keys(prev.dictionaries), ...Object.keys(next.dictionaries)])) {
      if (prev.dictionaries[language] !== next.dictionaries[language]) keys.push(DICTIONARY + language)
    }
  }
  return keys
}

/** The content of the record with the key in the state; undefined when the state has no such record anymore, which means it is to be deleted. */
export function recordOf(state: StoredState, key: string): unknown {
  if (key === META) return metaOf(state)
  if (key.startsWith(TRANSLATION)) return state.history.find((h) => h.id === key.slice(TRANSLATION.length))
  if (key.startsWith(DICTIONARY)) return state.dictionaries[key.slice(DICTIONARY.length)]
  return undefined
}

// Whether the value has the fields of a translation; a draft is a translation that has no creation time yet.
const isTranslation = (value: unknown, listed: boolean): boolean =>
  isObject(value) &&
  typeof value.id === 'string' &&
  (!listed || typeof value.createdAt === 'number') &&
  ['title', 'folder', 'language', 'text'].every((key) => typeof value[key] === 'string') &&
  ['done', 'open'].every((key) => Array.isArray(value[key])) &&
  isSourceLanguages(value.sourceLanguages) &&
  isPublishing(value.publishing) &&
  isPrint(value.print) &&
  isSentenceList(value.sentences)

/**
 * Whether the state has the shape the app needs. Data in any other shape (from an older version of the app, or damaged)
 * would break the app as soon as it is shown, so it has to be refused instead.
 */
export const isValidState = (state: Record<string, unknown>): boolean =>
  (state.theme === 'dark' || state.theme === 'light') &&
  ['languages', 'folders', 'openFolders', 'history'].every((key) => Array.isArray(state[key])) &&
  ['folderLanguages', 'folderPublishing', 'folderPrint', 'dictionaries'].every((key) => isObject(state[key])) &&
  Object.values(state.folderPrint as object).every(isPrint) &&
  (state.history as unknown[]).every((entry) => isTranslation(entry, true)) &&
  isTranslation(state.draft, false) &&
  Object.values(state.dictionaries as object).every(isDictionary)

/**
 * Builds the state from the saved records, converting records of an older format first. Returns null when nothing is
 * saved yet. Throws when the records cannot be used, so that the caller does not write over them.
 */
export function fromRecords(rows: [string, unknown][]): { state: StoredState; upgraded: boolean } | null {
  if (rows.length === 0) return null
  const records = new Map(rows)
  const stored = records.get(META) as Meta | undefined
  if (typeof stored?.version !== 'number') throw new Error('The saved data has no settings record.')
  if (stored.version > FORMAT_VERSION) throw new Error('The saved data was made by a newer version of the app.')
  if (stored.version < FIRST_VERSION) throw new Error('The saved data has an unknown format.')
  for (let version = stored.version; version < FORMAT_VERSION; version++) UPGRADES[version - FIRST_VERSION](records)

  const meta = records.get(META) as Meta
  const withPrefix = (prefix: string) => [...records].filter(([key]) => key.startsWith(prefix))
  // The translations are listed in the saved order.
  const position = new Map(meta.order.map((id, i): [string, number] => [id, i]))
  const history = withPrefix(TRANSLATION)
    .map(([, value]) => value as HistoryEntry)
    .sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0))
  const dictionaries = Object.fromEntries(withPrefix(DICTIONARY).map(([key, value]) => [key.slice(DICTIONARY.length), value as Dictionary]))
  const listed = history.find((h) => h.id === meta.draftId)
  const draft = meta.unlisted ?? (listed ? { ...draftOf(listed), done: meta.done, open: meta.open, focus: meta.focus } : emptyDraft())

  const state: StoredState = {
    theme: meta.theme,
    languages: meta.languages,
    folders: meta.folders,
    openFolders: meta.openFolders,
    folderLanguages: meta.folderLanguages,
    folderPublishing: meta.folderPublishing,
    folderPrint: Object.fromEntries(Object.entries(meta.folderPrint).map(([folder, print]) => [folder, completePrint(print)])),
    dictionaries,
    history: history.map(withCompletePrint),
    draft: withCompletePrint(draft),
  }
  if (!isValidState(state)) throw new Error('The saved data is damaged.')
  // A folder shares data with all its translations or with none, so a folder that is only partly ticked is unticked. When that changes
  // anything, the records are written again, like after an upgrade.
  const unshared = unshareIncompleteFolders(state)
  const unticked =
    unshared.history !== state.history || unshared.folderLanguages !== state.folderLanguages || unshared.folderPublishing !== state.folderPublishing || unshared.folderPrint !== state.folderPrint || unshared.draft !== state.draft
  return { state: { ...state, ...unshared }, upgraded: stored.version < FORMAT_VERSION || unticked }
}

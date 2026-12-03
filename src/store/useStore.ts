import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nextStep, type StepKey } from '../features/translation/steps'
import { parseSentences, removeSentence, sentenceList, sentencesFromText } from '../features/translation/sentences'
import { sameLanguage } from '../features/translation/languages'
import { titleTaken } from '../features/translation/titles'
import { emptyPublishing, type Publishing } from '../features/translation/publishing'
import { startsCapitalized, wordKey, type DictWord, type Dictionary } from '../features/dictionary/types'

/** A sentence of the text with its translation. */
export interface SentenceItem {
  original: string
  translation: string
  completed: boolean
  /** A note on the sentence; a sentence with a comment is framed in red. */
  comment?: string
  /** Whether the sentence is the last one of its paragraph. */
  paragraphEnd: boolean
}

/** A language the text is written in; only ticked ones are translated, the rest is kept as it is. */
export interface SourceLanguage {
  name: string
  translate: boolean
}

/** The languages shared by the translations of a folder that use them. */
export interface FolderLanguages {
  language: string
  sourceLanguages: SourceLanguage[]
}

export interface Draft {
  id: string
  title: string
  /** Folder name; an empty string means the translation is not in a folder. */
  folder: string
  language: string
  sourceLanguages: SourceLanguage[]
  /** Whether the languages are the ones shared by the translation's folder, so the Languages step is skipped. */
  useFolderLanguages: boolean
  /** Optional publishing data, shown in the final step. */
  publishing: Publishing
  /** Whether the publishing data is the one shared by the translation's folder. */
  useFolderPublishing: boolean
  text: string
  /** The sentences of the text with their translations, in order. */
  sentences: SentenceItem[]
  /** Keys of the completed steps. */
  done: StepKey[]
  /** Keys of the steps currently expanded. */
  open: StepKey[]
  /** Element id of the field that was last focused. */
  focus: string
}
export interface HistoryEntry {
  id: string
  title: string
  folder: string
  language: string
  sourceLanguages: SourceLanguage[]
  useFolderLanguages: boolean
  publishing: Publishing
  useFolderPublishing: boolean
  text: string
  sentences: SentenceItem[]
  createdAt: number
  /** Progress, panel and focus state, so reopening a translation looks the way it was left. */
  done: StepKey[]
  open: StepKey[]
  focus: string
}

const toEntry = (d: Draft, createdAt: number): HistoryEntry => ({
  id: d.id, title: d.title, folder: d.folder, language: d.language, sourceLanguages: d.sourceLanguages, useFolderLanguages: d.useFolderLanguages, publishing: d.publishing, useFolderPublishing: d.useFolderPublishing, text: d.text, sentences: d.sentences, createdAt, done: d.done, open: d.open, focus: d.focus,
})

// Stores the draft in the list, keeping the position and creation time of an existing entry.
const upsertEntry = (history: HistoryEntry[], d: Draft): HistoryEntry[] => {
  const existing = history.find((h) => h.id === d.id)
  return existing ? history.map((h) => (h.id === d.id ? toEntry(d, h.createdAt) : h)) : [toEntry(d, Date.now()), ...history]
}

// Updates the entry of the draft only if it already exists (a draft is listed once its title is confirmed).
const syncEntry = (history: HistoryEntry[], d: Draft): HistoryEntry[] =>
  history.map((h) => (h.id === d.id ? toEntry(d, h.createdAt) : h))

// Marks a step as done, collapses the others and opens the step that follows it.
const completeStep = (d: Draft, key: StepKey): Draft => {
  const next = nextStep(key)
  return { ...d, done: d.done.includes(key) ? d.done : [...d.done, key], open: next ? [next] : [] }
}

// Takes the translation, comment and completion off every sentence and keeps the sentences themselves.
const resetTranslations = (d: Draft): Draft => ({
  ...d,
  sentences: d.sentences.map(({ original, paragraphEnd }) => ({ original, paragraphEnd, translation: '', completed: false })),
  done: d.done.filter((key) => key !== 'translate'),
})

// Changes the sentence at `index` of the draft.
const updateSentence = (d: Draft, index: number, change: Partial<SentenceItem>): Draft => ({
  ...d,
  sentences: d.sentences.map((sentence, i) => (i === index ? { ...sentence, ...change } : sentence)),
})

const emptyDraft = (): Draft => ({ id: crypto.randomUUID(), title: '', folder: '', language: '', sourceLanguages: [], useFolderLanguages: false, publishing: emptyPublishing(), useFolderPublishing: false, text: '', sentences: [], done: [], open: ['intro'], focus: '' })

interface Store {
  theme: 'dark' | 'light'
  languages: string[]
  folders: string[]
  /** Names of the folders expanded in the sidebar. */
  openFolders: string[]
  /** The shared languages of folders, by folder name. */
  folderLanguages: Record<string, FolderLanguages>
  /** The shared publishing data of folders, by folder name. */
  folderPublishing: Record<string, Publishing>
  /** Dictionaries by language. */
  dictionaries: Record<string, Dictionary>
  history: HistoryEntry[]
  draft: Draft
  setTheme: (t: 'dark' | 'light') => void
  toggleStep: (key: StepKey) => void
  setFocus: (id: string) => void
  toggleFolder: (name: string) => void
  saveWord: (language: string, fields: string[], entry: DictWord) => void
  deleteTranslation: (id: string) => void
  deleteFolder: (name: string) => void
  deleteDictionary: (language: string) => void
  deleteWord: (language: string, word: string) => void
  /** Makes a word without an entry of its own show the entry `target` (which must exist) instead. */
  linkWord: (language: string, word: string, target: string) => void
  unlinkWord: (language: string, word: string) => void
  removeLanguage: (name: string) => void
  importWords: (language: string, entries: DictWord[], newFields: string[]) => void
  confirmIntro: () => void
  confirmTitle: (title: string, publishing: Publishing, useFolderPublishing: boolean) => void
  confirmFolder: (folder: string) => void
  confirmLanguages: (language: string, sourceLanguages: SourceLanguage[], useFolderLanguages: boolean) => void
  /** Sets the text and splits it into sentences; `translations` holds a pasted translation for each sentence position, empty where a sentence has none. */
  confirmText: (text: string, translations?: string[]) => void
  confirmSheet: (text: string, sentences: SentenceItem[]) => void
  confirmSentences: () => void
  /** The sentence actions take the position of the sentence in the list, starting at 0. */
  setTranslation: (index: number, translation: string) => void
  setCompleted: (index: number, completed: boolean) => void
  setComment: (index: number, comment: string) => void
  /** Removes a sentence together with its translation. */
  deleteSentence: (index: number) => void
  /** Deletes every translation of the open draft and keeps its sentences. */
  clearTranslations: () => void
  confirmTranslate: () => void
  confirmErrors: () => void
  newDraft: () => void
  openEntry: (e: HistoryEntry) => void
}

// Saves before version 13 hold the sentences as one text and the translations by sentence number (starting at 1).
interface LegacyTranslation {
  text: string
  completed: boolean
  comment?: string
}
type LegacyEntry = Omit<HistoryEntry, 'sentences'> & { sentences: string; translations: Record<number, LegacyTranslation> }
type LegacyDraft = Omit<Draft, 'sentences'> & { sentences: string; translations: Record<number, LegacyTranslation> }
type LegacyStore = Omit<Store, 'history' | 'draft'> & { history: LegacyEntry[]; draft: LegacyDraft }

// Builds the sentence list of a save before version 13. A save from before the sentence text existed (version 5) gets its sentences from its text.
const sentencesOf = ({ text, sentences, translations }: { text: string; sentences: string; translations?: Record<number, LegacyTranslation> }): SentenceItem[] =>
  (sentences ? sentenceList(parseSentences(sentences)) : sentencesFromText(text)).map((sentence, i) => {
    const saved = translations?.[i + 1]
    return saved ? { ...sentence, translation: saved.text, completed: saved.completed, ...(saved.comment && { comment: saved.comment }) } : sentence
  })

// Saves from before version 4 hold step numbers instead of keys; this is the numbering they used.
const LEGACY_KEYS: StepKey[] = ['intro', 'title', 'folder', 'language', 'text', 'sentences', 'prompt', 'translate', 'errors', 'final']
type Legacy = Partial<Omit<Store, 'history' | 'draft'>> & {
  history?: (Omit<HistoryEntry, 'done' | 'open' | 'sentences' | 'translations' | 'sourceLanguages' | 'useFolderLanguages' | 'publishing' | 'useFolderPublishing'> & { done?: number; open?: number[] })[]
  draft?: Omit<Draft, 'done' | 'open' | 'sentences' | 'translations'> & { done: number; open: number[] }
}

// Translations saved before source languages existed were translated with English as the only source language.
const assumedSources = (language: string): SourceLanguage[] => (language ? [{ name: 'English', translate: true }] : [])

// Converts saves that hold step numbers (before version 4) to step keys. Saves from before version 3 lack the
// introduction step and saves from before version 2 also lack the folder step, so their numbers are first
// brought to the numbering of version 3.
const fromNumbers = (old: Legacy, version: number): LegacyStore => {
  const toV3 = (n: number) => (version >= 3 ? n : version < 2 && n >= 2 ? n + 2 : n + 1)
  const keys = (numbers: number[] = []) => numbers.map((n) => LEGACY_KEYS[toV3(n) - 1]).filter(Boolean)
  const doneKeys = (count: number) => LEGACY_KEYS.slice(0, toV3(count))
  const history: LegacyEntry[] = (old.history ?? []).map((h) => ({
    ...h,
    title: h.title ?? '',
    folder: h.folder ?? '',
    sentences: '',
    translations: {},
    sourceLanguages: [],
    useFolderLanguages: false,
    publishing: emptyPublishing(),
    useFolderPublishing: false,
    done: h.done != null ? doneKeys(h.done) : LEGACY_KEYS.slice(0, h.text ? 5 : h.language ? 4 : 2),
    open: keys(h.open),
    focus: h.focus ?? '',
  }))
  const d = version >= 1 ? old.draft : undefined
  // A blank draft is replaced so that it starts with the introduction.
  const draft: LegacyDraft =
    d && d.done > 0
      ? { ...d, folder: d.folder ?? '', sentences: '', translations: {}, sourceLanguages: [], useFolderLanguages: false, publishing: emptyPublishing(), useFolderPublishing: false, done: doneKeys(d.done), open: keys(d.open), focus: d.focus ?? '' }
      : { ...emptyDraft(), sentences: '', translations: {} }
  return { ...old, history, draft, folders: old.folders ?? [], openFolders: old.openFolders ?? [] } as LegacyStore
}

// Words saved before version 9 have no capitalized flag or language: they keep the look they have and get no language.
const withWordDefaults = (dictionaries: Record<string, Dictionary>): Record<string, Dictionary> =>
  Object.fromEntries(
    Object.entries(dictionaries).map(([language, dictionary]) => [
      language,
      {
        ...dictionary,
        aliases: dictionary.aliases ?? {},
        words: Object.fromEntries(
          Object.entries(dictionary.words).map(([key, w]) => [key, { ...w, capitalized: w.capitalized ?? startsCapitalized(w.word), language: w.language ?? '' }]),
        ),
      },
    ]),
  )

export const useStore = create<Store>()(
  persist(
    (set) => ({
      theme: 'dark',
      languages: [],
      folders: [],
      openFolders: [],
      folderLanguages: {},
      folderPublishing: {},
      dictionaries: {},
      history: [],
      draft: emptyDraft(),
      setTheme: (theme) => set({ theme }),
      toggleStep: (key) =>
        set((s) => {
          const open = s.draft.open.includes(key) ? s.draft.open.filter((x) => x !== key) : [...s.draft.open, key]
          const draft = { ...s.draft, open }
          return { draft, history: syncEntry(s.history, draft) }
        }),
      setFocus: (focus) =>
        set((s) => {
          const draft = { ...s.draft, focus }
          return { draft, history: syncEntry(s.history, draft) }
        }),
      toggleFolder: (name) =>
        set((s) => ({ openFolders: s.openFolders.includes(name) ? s.openFolders.filter((f) => f !== name) : [...s.openFolders, name] })),
      // Saves the custom fields of the language's dictionary together with the edited word.
      saveWord: (language, fields, entry) =>
        set((s) => {
          const dictionary = s.dictionaries[language]
          const key = wordKey(entry.word)
          // A word that gets an entry of its own stops being linked to another entry.
          const aliases = Object.fromEntries(Object.entries(dictionary?.aliases ?? {}).filter(([alias]) => alias !== key))
          return { dictionaries: { ...s.dictionaries, [language]: { fields, words: { ...(dictionary?.words ?? {}), [key]: entry }, aliases } } }
        }),
      // Adds imported words to the language's dictionary; words that already exist are left untouched.
      importWords: (language, entries, newFields) =>
        set((s) => {
          const dictionary = s.dictionaries[language] ?? { fields: [], words: {}, aliases: {} }
          const words = { ...dictionary.words }
          const aliases = { ...dictionary.aliases }
          for (const entry of entries) {
            const key = wordKey(entry.word)
            if (!(key in words)) {
              words[key] = entry
              delete aliases[key]
            }
          }
          const fields = [...dictionary.fields, ...newFields.filter((f) => !dictionary.fields.some((x) => x.toLowerCase() === f.toLowerCase()))]
          return { dictionaries: { ...s.dictionaries, [language]: { fields, words, aliases } } }
        }),
      // Deleting the open translation leaves a new blank one in its place.
      deleteTranslation: (id) =>
        set((s) => ({ history: s.history.filter((h) => h.id !== id), draft: s.draft.id === id ? emptyDraft() : s.draft })),
      // A folder can only be deleted while it is empty.
      deleteFolder: (name) =>
        set((s) =>
          s.history.some((h) => h.folder === name)
            ? s
            : {
                folders: s.folders.filter((f) => f !== name),
                openFolders: s.openFolders.filter((f) => f !== name),
                folderLanguages: Object.fromEntries(Object.entries(s.folderLanguages).filter(([folder]) => folder !== name)),
                folderPublishing: Object.fromEntries(Object.entries(s.folderPublishing).filter(([folder]) => folder !== name)),
              },
        ),
      deleteDictionary: (language) =>
        set((s) => ({ dictionaries: Object.fromEntries(Object.entries(s.dictionaries).filter(([key]) => key !== language)) })),
      deleteWord: (language, word) =>
        set((s) => {
          const dictionary = s.dictionaries[language]
          if (!dictionary) return s
          const words = Object.fromEntries(Object.entries(dictionary.words).filter(([key]) => key !== wordKey(word)))
          // The words that were linked to the deleted entry have nothing to show anymore.
          const aliases = Object.fromEntries(Object.entries(dictionary.aliases).filter(([, target]) => target !== wordKey(word)))
          return { dictionaries: { ...s.dictionaries, [language]: { ...dictionary, words, aliases } } }
        }),
      linkWord: (language, word, target) =>
        set((s) => {
          const dictionary = s.dictionaries[language]
          if (!dictionary) return s
          const key = wordKey(word)
          // A target that is itself a link leads to its own entry, so links never form chains.
          const targetKey = dictionary.aliases[wordKey(target)] ?? wordKey(target)
          if (key === targetKey || key in dictionary.words || !(targetKey in dictionary.words)) return s
          return { dictionaries: { ...s.dictionaries, [language]: { ...dictionary, aliases: { ...dictionary.aliases, [key]: targetKey } } } }
        }),
      unlinkWord: (language, word) =>
        set((s) => {
          const dictionary = s.dictionaries[language]
          if (!dictionary) return s
          const aliases = Object.fromEntries(Object.entries(dictionary.aliases).filter(([alias]) => alias !== wordKey(word)))
          return { dictionaries: { ...s.dictionaries, [language]: { ...dictionary, aliases } } }
        }),
      // A language button can only be removed while no translation uses the language.
      removeLanguage: (name) =>
        set((s) => (s.history.some((h) => sameLanguage(h.language, name)) ? s : { languages: s.languages.filter((l) => !sameLanguage(l, name)) })),
      confirmIntro: () => set((s) => ({ draft: completeStep(s.draft, 'intro') })),
      confirmTitle: (title, publishing, useFolderPublishing) =>
        set((s) => {
          // A title can only be used once in a folder.
          if (titleTaken(s.history, s.draft.id, s.draft.folder, title)) return s
          const shared = useFolderPublishing && !!s.draft.folder
          // When the folder gave the languages, the Languages step is already done and the Text step opens next.
          const afterTitle = completeStep(s.draft, 'title')
          const draft = { ...(s.draft.useFolderLanguages ? completeStep(afterTitle, 'language') : afterTitle), title, publishing, useFolderPublishing: shared }
          // Shared publishing data is stored on the folder and copied to every translation in it that uses it.
          const folderPublishing = shared ? { ...s.folderPublishing, [draft.folder]: publishing } : s.folderPublishing
          const history = upsertEntry(s.history, draft).map((h) =>
            shared && h.folder === draft.folder && h.useFolderPublishing ? { ...h, publishing } : h,
          )
          return { folderPublishing, draft, history }
        }),
      confirmFolder: (name) =>
        set((s) => {
          // Folder names are compared case-insensitively so "Gita" and "gita" stay one folder.
          const existing = s.folders.find((f) => f.toLowerCase() === name.toLowerCase())
          const folder = existing ?? name
          // A title can only be used once in a folder.
          if (titleTaken(s.history, s.draft.id, folder, s.draft.title)) return s
          const base = { ...completeStep(s.draft, 'folder'), folder }
          // A folder with shared languages gives them to the translation, so the Languages step counts as done and is skipped (it stays available).
          const shared = folder ? s.folderLanguages[folder] : undefined
          const withLanguages = shared
            ? { ...base, language: shared.language, sourceLanguages: shared.sourceLanguages, useFolderLanguages: true, done: base.done.includes('language') ? base.done : [...base.done, 'language'] }
            : { ...base, useFolderLanguages: false }
          // A folder with shared publishing data gives it to the translation too.
          const sharedPublishing = folder ? s.folderPublishing[folder] : undefined
          const draft = sharedPublishing
            ? { ...withLanguages, publishing: sharedPublishing, useFolderPublishing: true }
            : { ...withLanguages, useFolderPublishing: false }
          return {
            folders: folder && !existing ? [folder, ...s.folders] : s.folders,
            draft,
            history: syncEntry(s.history, draft),
          }
        }),
      confirmLanguages: (language, sourceLanguages, useFolderLanguages) =>
        set((s) => {
          const shared = useFolderLanguages && !!s.draft.folder
          const draft = { ...completeStep(s.draft, 'language'), language, sourceLanguages, useFolderLanguages: shared }
          // Shared languages are stored on the folder and copied to every translation in it that uses them.
          const folderLanguages = shared ? { ...s.folderLanguages, [draft.folder]: { language, sourceLanguages } } : s.folderLanguages
          const history = upsertEntry(s.history, draft).map((h) =>
            shared && h.folder === draft.folder && h.useFolderLanguages ? { ...h, language, sourceLanguages } : h,
          )
          return { languages: s.languages.includes(language) ? s.languages : [language, ...s.languages], folderLanguages, draft, history }
        }),
      confirmText: (text, translations) =>
        set((s) => {
          // The sentence list is only rebuilt when the text changed, so a list from the AI is not overwritten.
          const rebuilt = !(text === s.draft.text && s.draft.sentences.length > 0)
          const sentences = rebuilt ? sentencesFromText(text) : s.draft.sentences
          const base = { ...completeStep(s.draft, 'text'), text, sentences }
          const reset = rebuilt ? resetTranslations(base) : base
          const draft = translations
            ? { ...reset, sentences: reset.sentences.map((sentence, i) => (translations[i] ? { ...sentence, translation: translations[i], completed: false } : sentence)) }
            : reset
          return { history: upsertEntry(s.history, draft), draft }
        }),
      // Data pasted from a Google Sheet replaces the text, the sentence list and the translations.
      confirmSheet: (text, sentences) =>
        set((s) => {
          const completed = completeStep(s.draft, 'text')
          const draft = { ...completed, text, sentences, done: completed.done.filter((key) => key !== 'translate') }
          return { draft, history: upsertEntry(s.history, draft) }
        }),
      confirmSentences: () =>
        set((s) => {
          const draft = completeStep(s.draft, 'sentences')
          return { draft, history: syncEntry(s.history, draft) }
        }),
      setTranslation: (index, translation) =>
        set((s) => {
          const draft = updateSentence(s.draft, index, { translation })
          return { draft, history: syncEntry(s.history, draft) }
        }),
      setCompleted: (index, completed) =>
        set((s) => {
          const draft = updateSentence(s.draft, index, { completed })
          return { draft, history: syncEntry(s.history, draft) }
        }),
      setComment: (index, comment) =>
        set((s) => {
          const draft = updateSentence(s.draft, index, { comment })
          return { draft, history: syncEntry(s.history, draft) }
        }),
      deleteSentence: (index) =>
        set((s) => {
          const draft = { ...s.draft, sentences: removeSentence(s.draft.sentences, index) }
          return { draft, history: syncEntry(s.history, draft) }
        }),
      clearTranslations: () =>
        set((s) => {
          const draft = resetTranslations(s.draft)
          return { draft, history: syncEntry(s.history, draft) }
        }),
      confirmErrors: () =>
        set((s) => {
          const draft = completeStep(s.draft, 'errors')
          return { draft, history: syncEntry(s.history, draft) }
        }),
      confirmTranslate: () =>
        set((s) => {
          const draft = completeStep(s.draft, 'translate')
          return { draft, history: syncEntry(s.history, draft) }
        }),
      newDraft: () => set({ draft: emptyDraft() }),
      openEntry: (e) =>
        set({
          draft: { id: e.id, title: e.title, folder: e.folder, language: e.language, sourceLanguages: e.sourceLanguages, useFolderLanguages: e.useFolderLanguages, publishing: e.publishing, useFolderPublishing: e.useFolderPublishing, text: e.text, sentences: e.sentences, done: e.done, open: e.open, focus: e.focus },
        }),
    }),
    {
      name: 'translation-tool',
      version: 13,
      // Version 5 added the sentence text (generated for saved texts), version 6 the translations, version 7 the dictionaries,
      // version 8 the source languages (earlier translations assumed English, so they get it ticked),
      // version 9 the capitalized flag and language of dictionary words,
      // version 10 the shared languages of folders, version 11 the publishing data, version 12 the links between dictionary words,
      // version 13 the sentence list, which replaced the sentence text and the translations by sentence number.
      migrate: (persisted, version) => {
        const old = version < 4 ? fromNumbers(persisted as Legacy, version) : (persisted as LegacyStore)
        const { translations: draftTranslations, ...draft } = old.draft
        return {
          ...old,
          dictionaries: withWordDefaults(old.dictionaries ?? {}),
          folderLanguages: old.folderLanguages ?? {},
          folderPublishing: old.folderPublishing ?? {},
          history: old.history.map(({ translations, ...h }) => ({ ...h, sentences: sentencesOf({ ...h, translations }),
            sourceLanguages: version < 8 ? assumedSources(h.language) : h.sourceLanguages,
            useFolderLanguages: h.useFolderLanguages ?? false,
            publishing: h.publishing ?? emptyPublishing(),
            useFolderPublishing: h.useFolderPublishing ?? false,
          })),
          draft: { ...draft, sentences: sentencesOf({ ...draft, translations: draftTranslations }),
            sourceLanguages: version < 8 ? assumedSources(old.draft.language) : old.draft.sourceLanguages,
            useFolderLanguages: old.draft.useFolderLanguages ?? false,
            publishing: old.draft.publishing ?? emptyPublishing(),
            useFolderPublishing: old.draft.useFolderPublishing ?? false,
          },
        }
      },
    },
  ),
)

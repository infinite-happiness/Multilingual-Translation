import { create } from 'zustand'
import { nextStep, type StepKey } from '../features/translation/steps'
import { insertSentence, removeSentence, replaceSentenceInText, sentencesFromText, textFromSentences, withParagraphStart, type AddWhere } from '../features/translation/sentences'
import { sameLanguage } from '../features/translation/languages'
import { languageConflicts, mergedLanguages, mergedPrint, mergedPublishing, printConflicts, publishingConflicts } from '../features/translation/folderSharing'
import { defaultPrint, type PrintSettings } from '../features/translation/print'
import { titleTaken, untitledTitle } from '../features/translation/titles'
import { emptyPublishing, forFolder, fromFolder, type Publishing } from '../features/translation/publishing'
import { addPublishingValues, emptyPublishingValues, type PublishingValues } from '../features/translation/publishingValues'
import { wordKey, type DictWord, type Dictionary } from '../features/dictionary/types'
import { carryBaseline } from '../features/translation/session'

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

/** A language the text is written in. Words that are not translated are either kept as they are or transliterated. */
export interface SourceLanguage {
  name: string
  translate: boolean
  /** Only set, to true, on a language that is not translated but written in the script of the target language. */
  transliterate?: boolean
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
  print: PrintSettings
  /** Whether the print settings are the ones shared by the translation's folder. */
  useFolderPrint: boolean
  text: string
  /** The sentences of the text with their translations, in order. */
  sentences: SentenceItem[]
  /** Keys of the completed steps. */
  done: StepKey[]
  /** The step being shown is the last key in this list. */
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
  print: PrintSettings
  useFolderPrint: boolean
  text: string
  sentences: SentenceItem[]
  createdAt: number
  /** Progress, panel and focus state, so reopening a translation looks the way it was left. */
  done: StepKey[]
  open: StepKey[]
  focus: string
}

const toEntry = (d: Draft, createdAt: number): HistoryEntry => ({
  id: d.id, title: d.title, folder: d.folder, language: d.language, sourceLanguages: d.sourceLanguages, useFolderLanguages: d.useFolderLanguages, publishing: d.publishing, useFolderPublishing: d.useFolderPublishing, print: d.print, useFolderPrint: d.useFolderPrint, text: d.text, sentences: d.sentences, createdAt, done: d.done, open: d.open, focus: d.focus,
})

// Stores the draft in the list, keeping the position and creation time of an existing entry.
const upsertEntry = (history: HistoryEntry[], d: Draft): HistoryEntry[] => {
  const existing = history.find((h) => h.id === d.id)
  return existing ? history.map((h) => (h.id === d.id ? toEntry(d, h.createdAt) : h)) : [toEntry(d, Date.now()), ...history]
}

// Updates the entry of the draft only if it already exists (a draft is listed once its title is confirmed).
const syncEntry = (history: HistoryEntry[], d: Draft): HistoryEntry[] =>
  history.map((h) => (h.id === d.id ? toEntry(d, h.createdAt) : h))

// Lists the draft like upsertEntry does, naming it untitled-N first when it has no title yet.
const listed = (history: HistoryEntry[], d: Draft): { draft: Draft; history: HistoryEntry[] } => {
  const draft = d.title.trim() ? d : { ...d, title: untitledTitle(history) }
  return { draft, history: upsertEntry(history, draft) }
}

// Swaps the item at `index` with the nearest item of its group in the direction of `offset`. The first and last item of a
// group cannot move further, so the list stays as it is.
const moved = <T>(list: T[], index: number, offset: -1 | 1, inGroup: (item: T) => boolean): T[] => {
  if (index < 0) return list
  let other = index + offset
  while (other >= 0 && other < list.length && !inGroup(list[other])) other += offset
  if (other < 0 || other >= list.length) return list
  const next = [...list]
  next[index] = list[other]
  next[other] = list[index]
  return next
}

// Marks a step as done and moves on to the step that follows it.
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

// Gives the custom values of a word the new names of renamed fields. All names are mapped in one pass, so chained or swapped names stay correct.
export const withRenamedFields = (word: DictWord, renames: Record<string, string>): DictWord => ({
  ...word,
  custom: Object.fromEntries(Object.entries(word.custom).map(([name, value]) => [renames[name] ?? name, value])),
})

/** Whether a folder other than `name` is already called `newName`. Case is ignored, so a folder can change the case of its own name. */
export const folderNameTaken = (folders: string[], name: string, newName: string): boolean =>
  folders.some((f) => f !== name && f.toLowerCase() === newName.toLowerCase())

// The data kept by folder name, without the data of one folder.
const withoutFolder = <T>(byFolder: Record<string, T>, name: string): Record<string, T> =>
  Object.fromEntries(Object.entries(byFolder).filter(([folder]) => folder !== name))

/** What the edit folder dialog changes about a folder: its name, and the shared data that the folder has. */
export interface FolderEdit {
  name: string
  /** The new shared languages. Left out when the folder does not share languages. */
  languages?: FolderLanguages
  /** The new shared publishing data, left out when the folder does not share it. */
  publishing?: Publishing
}

// Puts a translation of an edited folder in the folder under its new name, and gives it the new shared data it uses.
const withFolderEdit = <T extends Pick<Draft, 'folder' | 'language' | 'sourceLanguages' | 'useFolderLanguages' | 'publishing' | 'useFolderPublishing'>>(
  item: T,
  folder: string,
  edit: FolderEdit,
): T => ({
  ...item,
  folder,
  ...(edit.languages && item.useFolderLanguages ? edit.languages : {}),
  ...(edit.publishing && item.useFolderPublishing ? { publishing: fromFolder(edit.publishing, item.publishing) } : {}),
})

// Changes the sentence at `index` of the draft.
const updateSentence = (d: Draft, index: number, change: Partial<SentenceItem>): Draft => ({
  ...d,
  sentences: d.sentences.map((sentence, i) => {
    if (i !== index) return sentence
    const next = { ...sentence, ...change }
    carryBaseline(sentence, next)
    return next
  }),
})

export const emptyDraft = (): Draft => ({ id: crypto.randomUUID(), title: '', folder: '', language: '', sourceLanguages: [], useFolderLanguages: false, publishing: emptyPublishing(), useFolderPublishing: false, print: defaultPrint(), useFolderPrint: false, text: '', sentences: [], done: [], open: ['intro'], focus: '' })

/** The draft of a translation that is opened for editing. */
export const draftOf = (e: HistoryEntry): Draft => ({
  id: e.id, title: e.title, folder: e.folder, language: e.language, sourceLanguages: e.sourceLanguages, useFolderLanguages: e.useFolderLanguages, publishing: e.publishing, useFolderPublishing: e.useFolderPublishing, print: e.print, useFolderPrint: e.useFolderPrint, text: e.text, sentences: e.sentences, done: e.done, open: e.open, focus: e.focus,
})

export interface Store {
  theme: 'dark' | 'light'
  languages: string[]
  folders: string[]
  /** Names of the folders expanded in the sidebar. */
  openFolders: string[]
  /** The shared languages of folders, by folder name. */
  folderLanguages: Record<string, FolderLanguages>
  /** The shared publishing data of folders, by folder name. */
  folderPublishing: Record<string, Publishing>
  /** The shared print settings of folders, by folder name. */
  folderPrint: Record<string, PrintSettings>
  /**
   * The distinct values of the publishing text fields, alphabetically, for the buttons of the Title step. They are not saved: they are
   * rebuilt when the saved data is loaded, and a value that nothing uses anymore stays until then.
   */
  publishingValues: PublishingValues
  /** Dictionaries by language. */
  dictionaries: Record<string, Dictionary>
  history: HistoryEntry[]
  draft: Draft
  setTheme: (t: 'dark' | 'light') => void
  /** Shows the given step. */
  openStep: (key: StepKey) => void
  setFocus: (id: string) => void
  toggleFolder: (name: string) => void
  /** Moves a folder one place up (-1) or down (1). */
  moveFolder: (name: string, offset: -1 | 1) => void
  /** Moves a translation one place up (-1) or down (1) among the translations of its folder, or among those without one. */
  moveTranslation: (id: string, offset: -1 | 1) => void
  /** Saves the word with the custom fields of the dictionary. `renames` maps the old name of each renamed field to its new name and is applied to every word. */
  saveWord: (language: string, fields: string[], entry: DictWord, renames?: Record<string, string>) => void
  deleteTranslation: (id: string) => void
  deleteFolder: (name: string) => void
  /**
   * Gives a folder a new name, which its translations and shared data follow, and stores the shared data that is given. Every translation
   * of the folder gets that data, since a folder only has shared data when all its translations use it. An empty name or the name of
   * another folder is refused.
   */
  editFolder: (name: string, edit: FolderEdit) => void
  deleteDictionary: (language: string) => void
  deleteWord: (language: string, word: string) => void
  /** Makes a word without an entry of its own show the entry `target` (which must exist) instead. */
  linkWord: (language: string, word: string, target: string) => void
  unlinkWord: (language: string, word: string) => void
  removeLanguage: (name: string) => void
  importWords: (language: string, entries: DictWord[], newFields: string[]) => void
  confirmIntro: () => void
  confirmTitle: (title: string, publishing: Publishing, useFolderPublishing: boolean) => void
  /** Like confirmTitle, but the step stays as it is, for when the fields of the Title step are left. An empty title becomes untitled-N. */
  saveTitle: (title: string, publishing: Publishing, useFolderPublishing: boolean) => void
  confirmFolder: (folder: string) => void
  /** Changes the print settings of the open translation, or of its whole folder when they are shared. */
  setPrint: (print: PrintSettings) => void
  setUseFolderPrint: (use: boolean) => void
  confirmLanguages: (language: string, sourceLanguages: SourceLanguage[], useFolderLanguages: boolean) => void
  /** Sets the text and splits it into sentences; `translations` holds a pasted translation for each sentence position, empty where a sentence has none. */
  confirmText: (text: string, translations?: string[]) => void
  confirmSheet: (text: string, sentences: SentenceItem[]) => void
  /** Splits the text into sentences when its field is left, as long as that loses no work; the step stays as it is. */
  saveText: (text: string) => void
  confirmSentences: () => void
  /** The sentence actions take the position of the sentence in the list, starting at 0. */
  setTranslation: (index: number, translation: string) => void
  setCompleted: (index: number, completed: boolean) => void
  setComment: (index: number, comment: string) => void
  /** Changes the original text of a sentence, in the sentence list and in the pasted text; the translation and completion stay as they are. */
  setOriginal: (index: number, original: string) => void
  /** Adds an empty sentence before or after a sentence. The pasted text gets it when the sentence is given text. */
  addSentence: (index: number, where: AddWhere) => void
  /** Makes a sentence start a paragraph, or joins its paragraph to the previous one, and rebuilds the pasted text from the sentences. */
  setParagraphStart: (index: number, starts: boolean) => void
  /** Removes a sentence together with its translation, and rebuilds the pasted text from the remaining sentences. */
  deleteSentence: (index: number) => void
  /** Deletes every translation of the open draft and keeps its sentences. */
  clearTranslations: () => void
  confirmTranslate: () => void
  confirmErrors: () => void
  /** Completes a step that stores nothing of its own when it is done. */
  confirmStep: (key: StepKey) => void
  newDraft: () => void
  /** Empties everything the app holds (translations, folders, dictionaries and languages) and keeps the theme. */
  newProject: () => void
  openEntry: (e: HistoryEntry) => void
}

/** The part of the store that is saved: everything except the actions. */
export type StoredState = Pick<Store, 'theme' | 'languages' | 'folders' | 'openFolders' | 'folderLanguages' | 'folderPublishing' | 'folderPrint' | 'dictionaries' | 'history' | 'draft'>

/** The state after the title and publishing data are set. Completing the step moves on to the next one; saving does not. */
const withTitle = (s: Store, title: string, publishing: Publishing, useFolderPublishing: boolean, complete: boolean): Partial<Store> => {
  // A title can only be used once in a folder.
  if (titleTaken(s.history, s.draft.id, s.draft.folder, title)) return s
  const folder = s.draft.folder
  const wasShared = !!folder && !!s.folderPublishing[folder]
  const own = { id: s.draft.id, title: title.trim(), folder, publishing }
  // Sharing can only be turned on when the translations of the folder have no different values, which the Title step makes sure of.
  const shared = useFolderPublishing && !!folder && (wasShared || publishingConflicts(s.history, own).length === 0)
  // Turned on, the folder gets the one value that each field has, so an empty field is filled in and nothing is overwritten. Already
  // shared, the typed values are the new shared ones, and an emptied field is emptied for the whole folder.
  const effective = shared && !wasShared ? fromFolder(mergedPublishing(s.history, own), publishing) : publishing
  // When the folder gave the languages, the Languages step is already done and the Text step opens next.
  const afterTitle = complete ? completeStep(s.draft, 'title') : s.draft
  const base = complete && s.draft.useFolderLanguages ? completeStep(afterTitle, 'language') : afterTitle
  const listing = listed(s.history, { ...base, title: title.trim(), publishing: effective, useFolderPublishing: shared })
  const draft = listing.draft
  // Shared publishing data is stored on the folder and copied to every translation in it, which all use it; each keeps its own source text URL.
  // Turning it off unticks every translation of the folder, which keep their data, and removes the shared data.
  const folderPublishing = shared ? { ...s.folderPublishing, [folder]: forFolder(effective) } : wasShared ? withoutFolder(s.folderPublishing, folder) : s.folderPublishing
  const history = listing.history.map((h) => {
    if (!folder || h.folder !== folder) return h
    if (shared) return { ...h, publishing: fromFolder(effective, h.publishing), useFolderPublishing: true }
    return wasShared ? { ...h, useFolderPublishing: false } : h
  })
  return { folderPublishing, draft, history, publishingValues: addPublishingValues(s.publishingValues, [effective]) }
}

export const useStore = create<Store>()((set) => ({
  theme: 'dark',
  languages: [],
  folders: [],
  openFolders: [],
  folderLanguages: {},
  folderPublishing: {},
  folderPrint: {},
  publishingValues: emptyPublishingValues(),
  dictionaries: {},
  history: [],
  draft: emptyDraft(),
  setTheme: (theme) => set({ theme }),
  openStep: (key) =>
    set((s) => {
      const draft = { ...s.draft, open: [key] }
      return { draft, history: syncEntry(s.history, draft) }
    }),
  setFocus: (focus) =>
    set((s) => {
      const draft = { ...s.draft, focus }
      return { draft, history: syncEntry(s.history, draft) }
    }),
  toggleFolder: (name) =>
    set((s) => ({ openFolders: s.openFolders.includes(name) ? s.openFolders.filter((f) => f !== name) : [...s.openFolders, name] })),
  moveFolder: (name, offset) => set((s) => ({ folders: moved(s.folders, s.folders.indexOf(name), offset, () => true) })),
  moveTranslation: (id, offset) =>
    set((s) => {
      const index = s.history.findIndex((h) => h.id === id)
      return { history: moved(s.history, index, offset, (h) => h.folder === s.history[index].folder) }
    }),
  // Saves the custom fields of the language's dictionary together with the edited word; renamed fields are renamed in every word.
  saveWord: (language, fields, entry, renames = {}) =>
    set((s) => {
      const dictionary = s.dictionaries[language]
      const key = wordKey(entry.word)
      // A word that gets an entry of its own stops being linked to another entry.
      const aliases = Object.fromEntries(Object.entries(dictionary?.aliases ?? {}).filter(([alias]) => alias !== key))
      const stored = dictionary?.words ?? {}
      const words = Object.keys(renames).length ? Object.fromEntries(Object.entries(stored).map(([storedKey, word]) => [storedKey, withRenamedFields(word, renames)])) : stored
      return { dictionaries: { ...s.dictionaries, [language]: { fields, words: { ...words, [key]: entry }, aliases } } }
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
            folderPrint: withoutFolder(s.folderPrint, name),
          },
    ),
  editFolder: (name, edit) =>
    set((s) => {
      const next = edit.name.trim()
      if (!next || folderNameTaken(s.folders, name, next)) return s
      const { languages, publishing } = edit
      const renamed = (folder: string) => (folder === name ? next : folder)
      const renamedKeys = <T>(byFolder: Record<string, T>): Record<string, T> =>
        Object.fromEntries(Object.entries(byFolder).map(([folder, value]) => [renamed(folder), value]))
      return {
        folders: s.folders.map(renamed),
        openFolders: s.openFolders.map(renamed),
        folderLanguages: { ...renamedKeys(s.folderLanguages), ...(languages && { [next]: languages }) },
        folderPublishing: { ...renamedKeys(s.folderPublishing), ...(publishing && { [next]: forFolder(publishing) }) },
        folderPrint: renamedKeys(s.folderPrint),
        languages: languages && !s.languages.includes(languages.language) ? [languages.language, ...s.languages] : s.languages,
        publishingValues: publishing ? addPublishingValues(s.publishingValues, [publishing]) : s.publishingValues,
        // Translations of other folders stay the same objects, so they are not written again.
        history: s.history.map((h) => (h.folder === name ? withFolderEdit(h, next, edit) : h)),
        draft: s.draft.folder === name ? withFolderEdit(s.draft, next, edit) : s.draft,
      }
    }),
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
  confirmTitle: (title, publishing, useFolderPublishing) => set((s) => withTitle(s, title, publishing, useFolderPublishing, true)),
  saveTitle: (title, publishing, useFolderPublishing) => set((s) => withTitle(s, title, publishing, useFolderPublishing, false)),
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
        ? { ...base, language: shared.language, sourceLanguages: shared.sourceLanguages, useFolderLanguages: true, done: base.done.includes('language') ? base.done : [...base.done, 'language' as const] }
        : { ...base, useFolderLanguages: false }
      // A folder with shared publishing data gives it to the translation too.
      const sharedPublishing = folder ? s.folderPublishing[folder] : undefined
      const withPublishing = sharedPublishing
        ? { ...withLanguages, publishing: fromFolder(sharedPublishing, s.draft.publishing), useFolderPublishing: true }
        : { ...withLanguages, useFolderPublishing: false }
      // And the same for shared print settings.
      const sharedPrint = folder ? s.folderPrint[folder] : undefined
      const draft = sharedPrint ? { ...withPublishing, print: sharedPrint, useFolderPrint: true } : { ...withPublishing, useFolderPrint: false }
      return {
        folders: folder && !existing ? [folder, ...s.folders] : s.folders,
        draft,
        history: syncEntry(s.history, draft),
      }
    }),
  setPrint: (print) =>
    set((s) => {
      const folder = s.draft.folder
      const draft = { ...s.draft, print }
      if (!folder || !s.draft.useFolderPrint) return { draft, history: syncEntry(s.history, draft) }
      return {
        folderPrint: { ...s.folderPrint, [folder]: print },
        draft,
        history: s.history.map((h) => (h.folder === folder ? { ...h, print } : h)),
      }
    }),
  setUseFolderPrint: (use) =>
    set((s) => {
      const folder = s.draft.folder
      if (!folder) return s
      // Turning it off unticks every translation of the folder, which keep their settings.
      if (!use) {
        return {
          folderPrint: withoutFolder(s.folderPrint, folder),
          draft: { ...s.draft, useFolderPrint: false },
          history: s.history.map((h) => (h.folder === folder ? { ...h, useFolderPrint: false } : h)),
        }
      }
      if (printConflicts(s.history, s.draft).length > 0) return s
      const print = mergedPrint(s.history, s.draft)
      const draft = { ...s.draft, print, useFolderPrint: true }
      return {
        folderPrint: { ...s.folderPrint, [folder]: print },
        draft,
        history: syncEntry(s.history, draft).map((h) => (h.folder === folder ? { ...h, print, useFolderPrint: true } : h)),
      }
    }),
  confirmLanguages: (language, sourceLanguages, useFolderLanguages) =>
    set((s) => {
      const folder = s.draft.folder
      const wasShared = !!folder && !!s.folderLanguages[folder]
      const own = { id: s.draft.id, title: s.draft.title, folder, language, sourceLanguages }
      // Sharing can only be turned on when the translations of the folder have no different values, which the Languages step makes sure of.
      const shared = useFolderLanguages && !!folder && (wasShared || languageConflicts(s.history, own).length === 0)
      // Turned on, the folder gets the one value that each field has, so an empty field is filled in and nothing is overwritten. Already
      // shared, the typed values are the new shared ones.
      const languages = shared && !wasShared ? mergedLanguages(s.history, own) : { language, sourceLanguages }
      const draft = { ...completeStep(s.draft, 'language'), ...languages, useFolderLanguages: shared }
      // Shared languages are stored on the folder and copied to every translation in it, which all use them. Turning them off unticks
      // every translation of the folder, which keep their languages, and removes the shared languages.
      const folderLanguages = shared ? { ...s.folderLanguages, [folder]: languages } : wasShared ? withoutFolder(s.folderLanguages, folder) : s.folderLanguages
      const listing = listed(s.history, draft)
      const history = listing.history.map((h) => {
        if (!folder || h.folder !== folder) return h
        if (shared) return { ...h, ...languages, useFolderLanguages: true }
        return wasShared ? { ...h, useFolderLanguages: false } : h
      })
      return { languages: s.languages.includes(languages.language) ? s.languages : [languages.language, ...s.languages], folderLanguages, draft: listing.draft, history }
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
      return listed(s.history, draft)
    }),
  // Data pasted from a Google Sheet replaces the text, the sentence list and the translations.
  confirmSheet: (text, sentences) =>
    set((s) => {
      const completed = completeStep(s.draft, 'text')
      const draft = { ...completed, text, sentences, done: completed.done.filter((key) => key !== 'translate') }
      return listed(s.history, draft)
    }),
  saveText: (text) =>
    set((s) => {
      // Leaving the field must never lose work, so the sentences are only rebuilt while nothing is translated, completed or commented.
      const worked = s.draft.sentences.some((sentence) => sentence.translation.trim() || sentence.completed || sentence.comment?.trim())
      if (!text.trim() || worked || (text === s.draft.text && s.draft.sentences.length > 0)) return s
      return listed(s.history, resetTranslations({ ...s.draft, text, sentences: sentencesFromText(text) }))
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
  setOriginal: (index, original) =>
    set((s) => {
      const updated = updateSentence(s.draft, index, { original })
      // A sentence that had no text yet is not in the pasted text, so the text is rebuilt from the sentences. Any other change replaces
      // the sentence in the text, so both keep the same wording.
      const text = s.draft.sentences[index]?.original
        ? replaceSentenceInText(s.draft.text, s.draft.sentences, index, original)
        : textFromSentences(updated.sentences)
      const draft = { ...updated, text }
      return { draft, history: syncEntry(s.history, draft) }
    }),
  addSentence: (index, where) =>
    set((s) => {
      const before = s.draft.sentences
      const sentences = insertSentence(before, index, where)
      if (sentences === before) return s
      // The sentences that come after the new one move one place. The ones that only got another paragraph end are new objects, which keep their baseline.
      const position = where === 'sentence-before' ? index : index + 1
      before.forEach((sentence, i) => {
        const next = sentences[i < position ? i : i + 1]
        if (next !== sentence) carryBaseline(sentence, next)
      })
      const draft = { ...s.draft, sentences }
      return { draft, history: syncEntry(s.history, draft) }
    }),
  setParagraphStart: (index, starts) =>
    set((s) => {
      const sentences = withParagraphStart(s.draft.sentences, index, starts)
      if (sentences === s.draft.sentences) return s
      // The sentence before is a new object with another paragraph end, which keeps its baseline.
      carryBaseline(s.draft.sentences[index - 1], sentences[index - 1])
      const draft = { ...s.draft, sentences, text: textFromSentences(sentences) }
      return { draft, history: syncEntry(s.history, draft) }
    }),
  deleteSentence: (index) =>
    set((s) => {
      const sentences = removeSentence(s.draft.sentences, index)
      // The sentence before the removed one is a new object when it takes over the end of the paragraph.
      if (index > 0) carryBaseline(s.draft.sentences[index - 1], sentences[index - 1])
      const draft = { ...s.draft, sentences, text: textFromSentences(sentences) }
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
  confirmStep: (key) =>
    set((s) => {
      const draft = completeStep(s.draft, key)
      return { draft, history: syncEntry(s.history, draft) }
    }),
  newDraft: () => set({ draft: emptyDraft() }),
  newProject: () =>
    set((s) => ({
      theme: s.theme,
      languages: [],
      folders: [],
      openFolders: [],
      folderLanguages: {},
      folderPublishing: {},
      folderPrint: {},
      publishingValues: emptyPublishingValues(),
      dictionaries: {},
      history: [],
      draft: emptyDraft(),
    })),
  openEntry: (e) => set({ draft: draftOf(e) }),
}))

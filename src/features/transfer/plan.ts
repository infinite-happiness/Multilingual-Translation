import type { Dictionary } from '../dictionary/types'
import { sameLanguage } from '../translation/languages'
import { PUBLISHING_FIELDS, type Publishing } from '../translation/publishing'
import { findTitled } from '../translation/titles'
import type { ExportedPrint } from '../translation/print'
import type { FolderLanguages, SentenceItem, SourceLanguage, StoredState } from '../../store/useStore'
import { alignSentences } from './align'
import { planDictionary, type DictionaryChanges } from './dictionaryMerge'
import type { ExportedFolder, ExportedTranslation, ExportFile } from './format'

/** What to import from a file. */
export interface ImportSelection {
  /** Names of the folders of the file. A folder of a chosen translation is always imported. */
  folders: string[]
  /** Positions of the chosen translations in the list of translations of the file. */
  translations: number[]
}

/** The selection that holds everything in the file. */
export const selectAllInFile = (file: ExportFile): ImportSelection => ({
  folders: file.folders.map((folder) => folder.name),
  translations: file.translations.map((_, index) => index),
})

/** Which of the two versions to keep: the one in the app or the one in the file. */
export type Side = 'mine' | 'imported'

/** A setting that is in the file and is not the same in the app, with the version to keep. */
export interface SettingChoice<T> {
  /** What the app has; undefined when it has nothing. */
  mine: T | undefined
  imported: T
  choice: Side
}

export interface FolderPlan {
  /** The name of the folder in the app: the folder that has the name ignoring case, or else the name in the file. */
  name: string
  /** Whether the app has the folder already. A new folder is created with the settings of the file without asking. */
  exists: boolean
  languages?: SettingChoice<FolderLanguages>
  publishing?: SettingChoice<Publishing>
  /** Only set for a new folder; a folder that the app has keeps its own print settings. */
  print?: ExportedPrint
}

/** What happens to one sentence of a translation that exists in the app and the file. */
export type SentencePlan =
  /** The sentence stays as it is: it has no difference with the file, or it is not in the file at all. */
  | { kind: 'keep'; sentence: SentenceItem }
  /** The sentence has another translation or comment in the file. The choice is null until the user has chosen. */
  | { kind: 'differs'; mine: SentenceItem; imported: SentenceItem; choice: Side | null }
  /** The sentence is only in the file; it is added when `take` is true. */
  | { kind: 'add'; sentence: SentenceItem; take: boolean }

/** A translation that the app does not have yet, which is added as it is. */
export interface NewTranslationPlan {
  kind: 'new'
  index: number
  title: string
  /** The name of the folder in the app. */
  folder: string
  translation: ExportedTranslation
}

/** A translation that the app has already (same folder and title), which gets what it is missing. */
export interface MergeTranslationPlan {
  kind: 'merge'
  index: number
  title: string
  folder: string
  existingId: string
  language?: SettingChoice<string>
  sourceLanguages?: SettingChoice<SourceLanguage[]>
  publishing?: SettingChoice<Publishing>
  /** The sentences of the merged translation in their order. */
  sentences: SentencePlan[]
}

export type TranslationPlan = NewTranslationPlan | MergeTranslationPlan

export interface DictionaryPlan extends DictionaryChanges {
  /** The language of the dictionary in the app: the dictionary that has the language ignoring case, or else the language in the file. */
  language: string
  /** The language of the dictionary as it is called in the file. */
  fileLanguage: string
  exists: boolean
  /** The dictionary as it is in the file. */
  imported: Dictionary
}

export interface ImportPlan {
  folders: FolderPlan[]
  translations: TranslationPlan[]
  dictionaries: DictionaryPlan[]
}

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

const sameSources = (a: SourceLanguage[], b: SourceLanguage[]) =>
  a.length === b.length &&
  a.every((source, i) => sameLanguage(source.name, b[i].name) && source.translate === b[i].translate && !source.transliterate === !b[i].transliterate)

const sameFolderLanguages = (a: FolderLanguages, b: FolderLanguages) => sameLanguage(a.language, b.language) && sameSources(a.sourceLanguages, b.sourceLanguages)

const samePublishing = (a: Publishing, b: Publishing) => PUBLISHING_FIELDS.every(({ key }) => a[key].trim() === b[key].trim())

// A setting of the file only needs a choice when the app has the thing it belongs to and has it differently. A setting
// the file does not have is not imported. Where the choice is not obvious, the version of the app is kept.
function settingChoice<T>(exists: boolean, mine: T | undefined, imported: T | undefined, same: (a: T, b: T) => boolean): SettingChoice<T> | undefined {
  if (imported === undefined) return undefined
  if (!exists) return { mine: undefined, imported, choice: 'imported' }
  if (mine !== undefined && same(mine, imported)) return undefined
  return { mine, imported, choice: 'mine' }
}

function planFolder(state: StoredState, name: string, record: ExportedFolder | undefined): FolderPlan {
  const existing = state.folders.find((folder) => sameName(folder, name))
  const appName = existing ?? name
  const exists = existing !== undefined
  return {
    name: appName,
    exists,
    languages: settingChoice(exists, state.folderLanguages[appName], record?.languages, sameFolderLanguages),
    publishing: settingChoice(exists, state.folderPublishing[appName], record?.publishing, samePublishing),
    print: exists ? undefined : record?.print,
  }
}

const translationText = (sentence: SentenceItem) => sentence.translation.trim()
const comment = (sentence: SentenceItem) => (sentence.comment ?? '').trim()

// An empty version never wins over a filled one. When both are filled and differ, the choice is left to the user.
// When the translations are the same, the comments decide in the same way.
function defaultChoice(mine: SentenceItem, imported: SentenceItem): Side | null {
  const [a, b] = translationText(mine) === translationText(imported) ? [comment(mine), comment(imported)] : [translationText(mine), translationText(imported)]
  if (a && !b) return 'mine'
  if (!a && b) return 'imported'
  return null
}

function compareSentences(mine: SentenceItem, imported: SentenceItem): SentencePlan {
  if (translationText(mine) === translationText(imported) && comment(mine) === comment(imported)) return { kind: 'keep', sentence: mine }
  return { kind: 'differs', mine, imported, choice: defaultChoice(mine, imported) }
}

// Lays the two sentence lists over each other. Sentences that are in both are compared; the others stand between them,
// the ones of the app first.
function planSentences(mine: SentenceItem[], imported: SentenceItem[]): SentencePlan[] {
  const plan: SentencePlan[] = []
  let m = 0
  let i = 0
  const catchUp = (mineEnd: number, importedEnd: number) => {
    for (; m < mineEnd; m++) plan.push({ kind: 'keep', sentence: mine[m] })
    for (; i < importedEnd; i++) plan.push({ kind: 'add', sentence: imported[i], take: false })
  }
  for (const pair of alignSentences(mine.map((s) => s.original), imported.map((s) => s.original))) {
    catchUp(pair.mine, pair.imported)
    plan.push(compareSentences(mine[m], imported[i]))
    m++
    i++
  }
  catchUp(mine.length, imported.length)
  return plan
}

function planTranslation(state: StoredState, index: number, incoming: ExportedTranslation): TranslationPlan {
  const folder = state.folders.find((name) => sameName(name, incoming.folder)) ?? incoming.folder
  const existing = findTitled(state.history, incoming.folder, incoming.title)
  if (!existing) return { kind: 'new', index, title: incoming.title, folder, translation: incoming }

  return {
    kind: 'merge',
    index,
    title: existing.title,
    folder: existing.folder,
    existingId: existing.id,
    // A translation that follows the settings of its folder gets them from the folder, so they are decided there.
    language: existing.useFolderLanguages ? undefined : settingChoice(true, existing.language, incoming.language, sameLanguage),
    sourceLanguages: existing.useFolderLanguages ? undefined : settingChoice(true, existing.sourceLanguages, incoming.sourceLanguages, sameSources),
    publishing: existing.useFolderPublishing ? undefined : settingChoice(true, existing.publishing, incoming.publishing, samePublishing),
    sentences: planSentences(existing.sentences, incoming.sentences),
  }
}

/**
 * Works out what importing the selection of a file would do to the app, with the choices already made as far as they
 * are obvious. Nothing is changed; the user can change the choices in the plan before it is applied.
 */
export function planImport(state: StoredState, file: ExportFile, selection: ImportSelection): ImportPlan {
  const translations = selection.translations
    .filter((index) => file.translations[index] !== undefined)
    .map((index) => planTranslation(state, index, file.translations[index]))

  // The folders of the chosen translations come along with the chosen folders, so no translation loses its folder.
  const folderNames: string[] = []
  for (const name of [...selection.folders, ...selection.translations.filter((i) => file.translations[i]).map((i) => file.translations[i].folder)]) {
    if (name.trim() && !folderNames.some((known) => sameName(known, name))) folderNames.push(name)
  }
  const folders = folderNames.map((name) => planFolder(state, name, file.folders.find((record) => sameName(record.name, name))))

  const dictionaries = Object.entries(file.dictionaries).map(([fileLanguage, imported]): DictionaryPlan => {
    const key = Object.keys(state.dictionaries).find((known) => sameLanguage(known, fileLanguage))
    return { language: key ?? fileLanguage, fileLanguage, exists: key !== undefined, imported, ...planDictionary(key ? state.dictionaries[key] : undefined, imported) }
  })

  return { folders, translations, dictionaries }
}

/** How many differing sentences wait for a choice. Importing is only possible when this is zero. */
export const unresolvedCount = (plan: ImportPlan): number =>
  plan.translations.reduce(
    (total, translation) =>
      total + (translation.kind === 'merge' ? translation.sentences.filter((s) => s.kind === 'differs' && s.choice === null).length : 0),
    0,
  )

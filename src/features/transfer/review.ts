import { plural } from '../../lib/plural'
import type { DictionaryWordPlan } from './dictionaryMerge'
import type { ExportFile } from './format'
import { sameName, type DictionaryPlan, type FolderPlan, type ImportPlan, type ImportSelection, type MergeTranslationPlan, type Side, type TranslationPlan } from './plan'
import { folderState, type CheckState, type TreeData, type TreeFolder, type TreeItem, type TreeSelection } from './selection'

// What the import dialog needs to show a plan, let the user change its choices and report what was done.

// Something is up to date when importing it would change nothing.
const isTranslationUpToDate = (translation: TranslationPlan) =>
  translation.kind === 'merge' && !translation.language && !translation.sourceLanguages && !translation.publishing && translation.sentences.every((sentence) => sentence.kind === 'keep')

const isFolderUpToDate = (folder: FolderPlan) => folder.exists && !folder.languages && !folder.publishing

const isDictionaryUpToDate = (dictionary: DictionaryPlan) => dictionary.words.length === 0 && dictionary.links.length === 0

function describeTranslation(translation: TranslationPlan): string {
  if (translation.kind === 'new') return 'New translation'
  const differing = translation.sentences.filter((sentence) => sentence.kind === 'differs').length
  const onlyInFile = translation.sentences.filter((sentence) => sentence.kind === 'add').length
  const parts = [
    differing > 0 && plural(differing, 'sentence differs', 'sentences differ'),
    onlyInFile > 0 && `${plural(onlyInFile, 'sentence', 'sentences')} only in the file`,
    (translation.language || translation.sourceLanguages || translation.publishing) && 'settings differ',
  ].filter(Boolean)
  return `Exists, ${parts.join(', ')}`
}

function describeFolder(folder: FolderPlan | undefined, translations: number): string | undefined {
  const count = translations > 0 ? `, ${plural(translations, 'translation', 'translations')}` : ''
  if (!folder || !folder.exists) return `New folder${count}`
  if (folder.languages || folder.publishing) return `Settings differ${count}`
  return undefined
}

// How much of a dictionary is ticked: of the things it has to offer, all, some or none.
// A new word is ticked or not. A word the dictionary has stands for its new rows.
export function wordState(word: DictionaryWordPlan): CheckState {
  if (word.isNew) return word.take ? 'all' : 'none'
  const ticked = word.rows.filter((row) => row.take).length
  return ticked === 0 ? 'none' : ticked === word.rows.length ? 'all' : 'some'
}

const combine = (states: CheckState[]): CheckState =>
  states.length > 0 && states.every((state) => state === 'all') ? 'all' : states.every((state) => state === 'none') ? 'none' : 'some'

export const dictionaryState = (dictionary: DictionaryPlan): CheckState =>
  combine([...dictionary.words.map(wordState), ...dictionary.links.map((link): CheckState => (link.take ? 'all' : 'none'))])

export const dictionariesState = (dictionaries: DictionaryPlan[]): CheckState => combine(dictionaries.map(dictionaryState))

/** Whether anything of the dictionary is ticked, which is when it is imported. */
export const takesAnything = (dictionary: DictionaryPlan): boolean => dictionaryState(dictionary) !== 'none'

export interface DictionaryCounts {
  /** Words that the dictionary does not have. */
  newWords: number
  /** Rows added to words that the dictionary has. */
  newRows: number
  newLinks: number
}

/** What a dictionary adds when only what is ticked counts, or what it has to offer when everything counts. */
export function dictionaryCounts(dictionary: DictionaryPlan, onlyTicked: boolean): DictionaryCounts {
  const wanted = (ticked: boolean) => ticked || !onlyTicked
  return {
    newWords: dictionary.words.filter((word) => word.isNew && wanted(word.take)).length,
    newRows: dictionary.words.filter((word) => !word.isNew).reduce((total, word) => total + word.rows.filter((row) => wanted(row.take)).length, 0),
    newLinks: dictionary.links.filter((link) => wanted(link.take)).length,
  }
}

export const dictionaryTotals = (plan: ImportPlan): DictionaryCounts =>
  plan.dictionaries.reduce<DictionaryCounts>(
    (total, dictionary) => {
      const counts = dictionaryCounts(dictionary, true)
      return { newWords: total.newWords + counts.newWords, newRows: total.newRows + counts.newRows, newLinks: total.newLinks + counts.newLinks }
    },
    { newWords: 0, newRows: 0, newLinks: 0 },
  )

/** What a dictionary has to offer, in words. */
export function describeDictionary(dictionary: DictionaryPlan): string {
  const { newWords, newRows, newLinks } = dictionaryCounts(dictionary, false)
  const parts = [
    newWords > 0 && plural(newWords, 'new word', 'new words'),
    newRows > 0 && plural(newRows, 'new translation row', 'new translation rows'),
    newLinks > 0 && plural(newLinks, 'new link', 'new links'),
    dictionary.skipped.length > 0 && `${plural(dictionary.skipped.length, 'word', 'words')} left out because they are links here`,
  ].filter(Boolean)
  return `${dictionary.exists ? '' : 'New dictionary: '}${parts.join(', ')}`
}

/** What is already in the app and is therefore left out of the list, by name. */
export interface UpToDate {
  folders: string[]
  translations: string[]
  dictionaries: string[]
}

export interface ImportView {
  /** The folders and translations to choose from. The ids of the translations are their positions in the file. */
  tree: TreeData
  /** The languages of the dictionaries that have something to import. */
  dictionaries: string[]
  upToDate: UpToDate
}

/** Splits the content of a file into what can be imported and what is up to date already. */
export function importView(file: ExportFile, plan: ImportPlan): ImportView {
  const translationPlans = new Map(plan.translations.map((translation): [number, TranslationPlan] => [translation.index, translation]))
  const upToDate: UpToDate = { folders: [], translations: [], dictionaries: [] }

  const itemsOf = (folder: string): TreeItem[] =>
    file.translations.flatMap((translation, index): TreeItem[] => {
      const item = translationPlans.get(index)
      if (!item || !sameName(translation.folder, folder)) return []
      if (isTranslationUpToDate(item)) {
        upToDate.translations.push(translation.folder.trim() ? `${translation.folder} / ${translation.title}` : translation.title)
        return []
      }
      return [{ id: String(index), label: translation.title, detail: describeTranslation(item) }]
    })

  // A folder is listed under its name in the file, whether the file lists it itself or only its translations mention it.
  const names: string[] = []
  for (const name of [...file.folders.map((folder) => folder.name), ...file.translations.map((translation) => translation.folder)]) {
    if (name.trim() && !names.some((known) => sameName(known, name))) names.push(name)
  }

  const folders: TreeFolder[] = []
  for (const name of names) {
    const items = itemsOf(name)
    const folderPlan = plan.folders.find((folder) => sameName(folder.name, name))
    if (items.length === 0 && (!folderPlan || isFolderUpToDate(folderPlan))) {
      // A folder that only has up to date translations is covered by those.
      if (!file.translations.some((translation) => sameName(translation.folder, name))) upToDate.folders.push(name)
      continue
    }
    folders.push({ name, items, detail: describeFolder(folderPlan, items.length) })
  }

  const dictionaries: string[] = []
  for (const dictionary of plan.dictionaries) {
    if (isDictionaryUpToDate(dictionary)) upToDate.dictionaries.push(dictionary.fileLanguage)
    else dictionaries.push(dictionary.fileLanguage)
  }

  return { tree: { folders, loose: itemsOf(''), dictionaries: [] }, dictionaries, upToDate }
}

/** What to import for what is ticked. A folder comes along when anything in it is ticked. */
export const toImportSelection = (tree: TreeData, selection: TreeSelection): ImportSelection => ({
  folders: tree.folders.filter((folder) => folderState(folder, selection) !== 'none').map((folder) => folder.name),
  translations: [...selection.items].map(Number),
})

/** The part of a plan that is ticked, with the choices that were made. Dictionaries are in it when anything of them is ticked. */
export function restrictPlan(plan: ImportPlan, selection: ImportSelection): ImportPlan {
  const chosen = new Set(selection.translations)
  const translations = plan.translations.filter((translation) => chosen.has(translation.index))
  return {
    translations,
    folders: plan.folders.filter(
      (folder) => selection.folders.some((name) => sameName(name, folder.name)) || translations.some((translation) => sameName(translation.folder, folder.name)),
    ),
    dictionaries: plan.dictionaries.filter(takesAnything),
  }
}

/** Whether the user has something to decide: an existing translation that gets sentences or settings, or a folder whose settings differ. */
export const needsReview = (plan: ImportPlan): boolean =>
  plan.translations.some((translation) => translation.kind === 'merge') || plan.folders.some((folder) => folder.exists && Boolean(folder.languages || folder.publishing))

// The functions below return a new plan with one choice changed. Translations are found by their position in the file, and
// sentences by their position in the sentence list of the plan. Dictionaries are found by their language in the file.

const changeTranslation = (plan: ImportPlan, index: number, change: (translation: MergeTranslationPlan) => MergeTranslationPlan): ImportPlan => ({
  ...plan,
  translations: plan.translations.map((translation) => (translation.kind === 'merge' && translation.index === index ? change(translation) : translation)),
})

export const setSentenceChoice = (plan: ImportPlan, index: number, position: number, choice: Side): ImportPlan =>
  changeTranslation(plan, index, (translation) => ({
    ...translation,
    sentences: translation.sentences.map((sentence, i) => (i === position && sentence.kind === 'differs' ? { ...sentence, choice } : sentence)),
  }))

export const setSentenceTake = (plan: ImportPlan, index: number, position: number, take: boolean): ImportPlan =>
  changeTranslation(plan, index, (translation) => ({
    ...translation,
    sentences: translation.sentences.map((sentence, i) => (i === position && sentence.kind === 'add' ? { ...sentence, take } : sentence)),
  }))

export function setSettingChoice(plan: ImportPlan, index: number, key: 'language' | 'sourceLanguages' | 'publishing', choice: Side): ImportPlan {
  return changeTranslation(plan, index, (translation) => {
    if (key === 'language' && translation.language) return { ...translation, language: { ...translation.language, choice } }
    if (key === 'sourceLanguages' && translation.sourceLanguages) return { ...translation, sourceLanguages: { ...translation.sourceLanguages, choice } }
    if (key === 'publishing' && translation.publishing) return { ...translation, publishing: { ...translation.publishing, choice } }
    return translation
  })
}

export const setFolderChoice = (plan: ImportPlan, name: string, key: 'languages' | 'publishing', choice: Side): ImportPlan => ({
  ...plan,
  folders: plan.folders.map((folder) => {
    if (folder.name !== name) return folder
    if (key === 'languages' && folder.languages) return { ...folder, languages: { ...folder.languages, choice } }
    if (key === 'publishing' && folder.publishing) return { ...folder, publishing: { ...folder.publishing, choice } }
    return folder
  }),
})

/** Gives every differing sentence that has no choice yet the existing version. Choices that were made stay. */
export const keepExistingForRemaining = (plan: ImportPlan): ImportPlan => ({
  ...plan,
  translations: plan.translations.map((translation) =>
    translation.kind === 'merge'
      ? { ...translation, sentences: translation.sentences.map((sentence) => (sentence.kind === 'differs' && sentence.choice === null ? { ...sentence, choice: 'mine' as const } : sentence)) }
      : translation,
  ),
})

const changeDictionary = (plan: ImportPlan, fileLanguage: string | null, change: (dictionary: DictionaryPlan) => DictionaryPlan): ImportPlan => ({
  ...plan,
  dictionaries: plan.dictionaries.map((dictionary) => (fileLanguage === null || dictionary.fileLanguage === fileLanguage ? change(dictionary) : dictionary)),
})

/** Ticks or unticks everything of a dictionary, or of all dictionaries when `fileLanguage` is null. */
export const setDictionaryTake = (plan: ImportPlan, fileLanguage: string | null, take: boolean): ImportPlan =>
  changeDictionary(plan, fileLanguage, (dictionary) => ({
    ...dictionary,
    words: dictionary.words.map((word) => ({ ...word, take, rows: word.rows.map((row) => ({ ...row, take })) })),
    links: dictionary.links.map((link) => ({ ...link, take })),
  }))

/** Ticks or unticks a word. For a word the dictionary has, that is all its new rows; a new word keeps its rows as they are ticked. */
export const setWordTake = (plan: ImportPlan, fileLanguage: string, key: string, take: boolean): ImportPlan =>
  changeDictionary(plan, fileLanguage, (dictionary) => ({
    ...dictionary,
    words: dictionary.words.map((word) => {
      if (word.key !== key) return word
      return word.isNew ? { ...word, take } : { ...word, take, rows: word.rows.map((row) => ({ ...row, take })) }
    }),
  }))

export const setRowTake = (plan: ImportPlan, fileLanguage: string, key: string, rowIndex: number, take: boolean): ImportPlan =>
  changeDictionary(plan, fileLanguage, (dictionary) => ({
    ...dictionary,
    words: dictionary.words.map((word) => (word.key === key ? { ...word, rows: word.rows.map((row, i) => (i === rowIndex ? { ...row, take } : row)) } : word)),
  }))

export const setLinkTake = (plan: ImportPlan, fileLanguage: string, alias: string, take: boolean): ImportPlan =>
  changeDictionary(plan, fileLanguage, (dictionary) => ({
    ...dictionary,
    links: dictionary.links.map((link) => (link.alias === alias ? { ...link, take } : link)),
  }))

/** What an import did. */
export interface ImportSummary {
  addedTranslations: number
  changedTranslations: number
  replacedSentences: number
  addedSentences: number
  newFolders: number
  newDictionaries: number
  newWords: number
  newRows: number
  newLinks: number
}

const changesTranslation = (translation: MergeTranslationPlan) =>
  translation.language?.choice === 'imported' ||
  translation.sourceLanguages?.choice === 'imported' ||
  translation.publishing?.choice === 'imported' ||
  translation.sentences.some((sentence) => (sentence.kind === 'differs' && sentence.choice === 'imported') || (sentence.kind === 'add' && sentence.take))

/** Counts what applying the plan changes. */
export function summarize(plan: ImportPlan): ImportSummary {
  const merges = plan.translations.filter((translation): translation is MergeTranslationPlan => translation.kind === 'merge')
  const sentences = merges.flatMap((translation) => translation.sentences)
  return {
    addedTranslations: plan.translations.filter((translation) => translation.kind === 'new').length,
    changedTranslations: merges.filter(changesTranslation).length,
    replacedSentences: sentences.filter((sentence) => sentence.kind === 'differs' && sentence.choice === 'imported').length,
    addedSentences: sentences.filter((sentence) => sentence.kind === 'add' && sentence.take).length,
    newFolders: plan.folders.filter((folder) => !folder.exists).length,
    newDictionaries: plan.dictionaries.filter((dictionary) => !dictionary.exists && takesAnything(dictionary)).length,
    ...dictionaryTotals(plan),
  }
}
